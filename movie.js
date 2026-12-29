// Local, silent 9:16 export. No server, WASM or external codec downloads.
(() => {
  'use strict';
  const W = 1080, H = 1920, FPS = 30, COUNT = FPS * 10;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const timestamp = i => Math.round(i * 1e6 / FPS);
  function check(signal) {
    if (signal && signal.aborted) throw new DOMException('已取消导出', 'AbortError');
  }

  // ISO BMFF, one video track. All frame times are exact integers at 30 Hz.
  const u16 = n => Uint8Array.of(n >>> 8, n);
  const u32 = n => Uint8Array.of(n >>> 24, n >>> 16, n >>> 8, n);
  const ascii = s => new TextEncoder().encode(s);
  const zeros = n => new Uint8Array(n);
  function join(...parts) {
    const result = zeros(parts.reduce((n, part) => n + part.length, 0));
    let pos = 0;
    for (const part of parts) { result.set(part, pos); pos += part.length; }
    return result;
  }
  const box = (type, ...fields) => join(
    u32(8 + fields.reduce((n, field) => n + field.length, 0)), ascii(type), ...fields);
  const full = (type, flags, ...fields) => box(type, u32(flags), ...fields);
  function mp4(avcC, samples) {
    const ftyp = box('ftyp', ascii('isom'), u32(512), ascii('isomiso2avc1mp41'));
    const matrix = join(u32(65536), zeros(12), u32(65536), zeros(12), u32(1 << 30));
    const time = join(zeros(8), u32(FPS), u32(COUNT));
    const mvhd = full('mvhd', 0, time, u32(65536), u16(256), zeros(10), matrix, zeros(24), u32(2));
    const tkhd = full('tkhd', 7, zeros(8), u32(1), zeros(4), u32(COUNT), zeros(16),
      matrix, u32(W << 16), u32(H << 16));
    const mdhd = full('mdhd', 0, time, u16(0x55c4), u16(0)); // und
    const hdlr = full('hdlr', 0, zeros(4), ascii('vide'), zeros(12), ascii('VideoHandler\0'));
    const vmhd = full('vmhd', 1, zeros(8));
    const dinf = box('dinf', full('dref', 0, u32(1), full('url ', 1)));
    const avc1 = box('avc1', zeros(6), u16(1), zeros(16), u16(W), u16(H),
      u32(72 << 16), u32(72 << 16), zeros(4), u16(1), zeros(32),
      u16(24), u16(65535), box('avcC', avcC));
    const stsd = full('stsd', 0, u32(1), avc1);
    const stts = full('stts', 0, u32(1), u32(COUNT), u32(1));
    // Some encoders return reordered frames. Preserve decoding order in mdat.
    const offsets = samples.map((s, i) => s.frame - i);
    const ctts = offsets.some(Boolean) ? full('ctts', 1 << 24, u32(COUNT),
      ...offsets.map(n => join(u32(1), u32(n)))) : zeros(0);
    const keys = samples.flatMap((s, i) => s.key ? [u32(i + 1)] : []);
    const stss = full('stss', 0, u32(keys.length), ...keys);
    const stsc = full('stsc', 0, u32(1), u32(1), u32(COUNT), u32(1));
    const stsz = full('stsz', 0, u32(0), u32(COUNT), ...samples.map(s => u32(s.data.length)));
    function metadata(offset) {
      const stco = full('stco', 0, u32(1), u32(offset));
      const stbl = box('stbl', stsd, stts, ctts, stss, stsc, stsz, stco);
      const mdia = box('mdia', mdhd, hdlr, box('minf', vmhd, dinf, stbl));
      return box('moov', mvhd, box('trak', tkhd, mdia));
    }
    const moov = metadata(ftyp.length + metadata(0).length + 8);
    const payload = samples.map(s => s.data);
    const header = join(u32(8 + payload.reduce((n, p) => n + p.length, 0)), ascii('mdat'));
    return new Blob([ftyp, moov, header, ...payload], { type: 'video/mp4' });
  }

  async function encode(canvas, draw, progress, signal) {
    if (!window.VideoEncoder || !window.VideoFrame) return null;
    let config;
    for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.420028']) {
      const candidate = {codec, width: W, height: H, bitrate: 12e6, framerate: FPS,
        avc: {format: 'avc'}, latencyMode: 'quality'};
      if (await VideoEncoder.isConfigSupported(candidate).then(r => r.supported, () => false)) {
        config = candidate;
        break;
      }
    }
    if (!config) return null;
    let description, failure;
    const samples = [];
    const encoder = new VideoEncoder({
      output(chunk, metadata) {
        const data = zeros(chunk.byteLength);
        chunk.copyTo(data);
        const configBytes = metadata?.decoderConfig?.description;
        if (configBytes) description = new Uint8Array(configBytes);
        samples.push({data, frame: Math.round(chunk.timestamp * FPS / 1e6), key: chunk.type === 'key'});
      },
      error(error) { failure = error; }
    });
    try {
      encoder.configure(config);
      let lastYield = performance.now();
      for (let i = 0; i < COUNT; i++) {
        // Bound the number of queued 1080p frames and keep Cancel responsive.
        while (encoder.encodeQueueSize > 4 && !failure) {
          check(signal);
          if (performance.now() - lastYield > 15000) throw Error('视频编码超时');
          await wait(5);
        }
        if (performance.now() - lastYield > 55) {
          await wait(0);
          lastYield = performance.now();
        }
        check(signal);
        if (failure) throw failure;
        draw(i / FPS);
        const frame = new VideoFrame(canvas, {timestamp: timestamp(i), duration: timestamp(i + 1) - timestamp(i)});
        try { encoder.encode(frame, {keyFrame: i % (2 * FPS) === 0}); }
        finally { frame.close(); }
        progress((i + 1) / (COUNT + 1));
      }
      let flushed = false;
      encoder.flush().then(() => { flushed = true; }, err => { failure = err; });
      const deadline = performance.now() + 20000;
      while (!flushed && !failure) {
        check(signal);
        if (performance.now() > deadline) throw Error('视频封装超时');
        await wait(10);
      }
      if (failure) throw failure;
      if (!description || samples.length !== COUNT || !samples[0].key ||
          new Set(samples.map(s => s.frame)).size !== COUNT) throw Error('视频帧不完整');
      return {blob: mp4(description, samples), ext: 'mp4'};
    } finally {
      if (encoder.state !== 'closed') encoder.close();
    }
  }

  // Real-time fallback for browsers with no available AVC encoder.
  async function record(canvas, draw, progress, signal) {
    if (!canvas.captureStream || !window.MediaRecorder) return null;
    const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4']
      .find(type => MediaRecorder.isTypeSupported(type));
    if (!mimeType) return null;
    check(signal);
    draw(0);
    const stream = canvas.captureStream(FPS);
    const parts = [];
    let recorder, failure, stopped = false;
    try {
      recorder = new MediaRecorder(stream, {mimeType, videoBitsPerSecond: 12e6});
      recorder.ondataavailable = evt => { if (evt.data.size) parts.push(evt.data); };
      recorder.onerror = evt => { failure = evt.error || Error('录制中断'); };
      recorder.onstop = () => { stopped = true; };
      recorder.start();
      const start = performance.now();
      for (let i = 0; i < COUNT;) {
        check(signal);
        if (failure) throw failure;
        if (i) draw(i / FPS);
        else stream.getVideoTracks()[0]?.requestFrame?.();
        progress(i / COUNT);
        await wait(Math.max(0, start + (i + 1) * 1000 / FPS - performance.now()));
        // Skip late frames instead of lengthening the whole show on slower devices.
        i = Math.max(i + 1, Math.floor((performance.now() - start) * FPS / 1000));
      }
      recorder.stop();
      const deadline = performance.now() + 15000;
      while (!stopped && !failure) {
        check(signal);
        if (performance.now() > deadline) throw Error('视频写入超时');
        await wait(10);
      }
      if (failure || !parts.length) throw Error('未能完成录制');
      const type = mimeType.split(';')[0];
      return {blob: new Blob(parts, {type}), ext: type.split('/')[1]};
    } finally {
      if (recorder && recorder.state !== 'inactive') recorder.stop();
      stream.getTracks().forEach(track => track.stop());
    }
  }

  window.makeMovie = async function makeMovie(drawFrame, onProgress, signal) {
    check(signal);
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d', {alpha: false});
    if (!ctx) throw Error('无法创建画布，请关闭多余的页面后重试');
    const progress = typeof onProgress === 'function' ? onProgress : () => {};
    let drawFailed = false;
    function draw(t) {
      ctx.save();
      try { drawFrame(ctx, W, H, t); }
      catch (error) { drawFailed = true; throw error; }
      finally { ctx.restore(); }
    }
    try {
      progress(0);
      let result;
      try { result = await encode(canvas, draw, progress, signal); }
      catch (error) {
        check(signal);
        if (drawFailed || error.name === 'SecurityError') throw error;
        progress(0);
      }
      if (!result) result = await record(canvas, draw, progress, signal);
      check(signal);
      if (!result) throw Error('没有可用的视频编码器');
      progress(1);
      return result;
    } catch (error) {
      check(signal);
      if (drawFailed) throw Error('画面绘制失败，请重新载入场景后再试');
      if (error.name === 'SecurityError') throw Error('浏览器限制了背景图的读取，请打开打包好的单文件网页版重试');
      throw Error('导出失败，请保持页面在前台，使用新版 Chrome 或 Edge 重试');
    } finally {
      canvas.width = canvas.height = 1;
    }
  };
})();
