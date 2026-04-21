const fs = require('fs');
const path = require('path');

const sampleRate = 44100;

function createWavFile(filename, bufferFunc, lengthSec, masterVolume = 0.95) {
    // Add 1.0 seconds of silence padding to prevent Android short audio playback bugs
    const totalLengthSec = lengthSec + 1.0;
    const numSamples = Math.floor(totalLengthSec * sampleRate);
    const audioData = new Float32Array(numSamples);
    
    // Fill buffer and find peak
    let maxAmp = 0;
    for (let i = 0; i < numSamples; i++) {
        let val = bufferFunc(i / sampleRate);
        if (Number.isNaN(val)) val = 0; // NaN safety fallback
        audioData[i] = val;
        if (Math.abs(audioData[i]) > maxAmp) {
            maxAmp = Math.abs(audioData[i]);
        }
    }

    // Normalize perfectly to masterVolume to avoid clipping in mobile speakers
    const scale = maxAmp > 0 ? (masterVolume / maxAmp) : 1;
    for (let i = 0; i < numSamples; i++) {
        audioData[i] *= scale;
    }

    const byteRate = sampleRate * 2; // 16-bit mono
    const blockAlign = 2; // 16-bit mono
    const dataSize = numSamples * 2;
    const buffer = Buffer.alloc(44 + dataSize);

    // RIFF chunk descriptor
    buffer.write('RIFF', 0);
    buffer.writeUInt32LE(36 + dataSize, 4);
    buffer.write('WAVE', 8);

    // fmt sub-chunk
    buffer.write('fmt ', 12);
    buffer.writeUInt32LE(16, 16); 
    buffer.writeUInt16LE(1, 20); 
    buffer.writeUInt16LE(1, 22); 
    buffer.writeUInt32LE(sampleRate, 24); 
    buffer.writeUInt32LE(byteRate, 28); 
    buffer.writeUInt16LE(blockAlign, 32); 
    buffer.writeUInt16LE(16, 34); 

    // data sub-chunk
    buffer.write('data', 36);
    buffer.writeUInt32LE(dataSize, 40);

    for (let i = 0; i < numSamples; i++) {
        let sample = Math.max(-1, Math.min(1, audioData[i]));
        sample = sample < 0 ? sample * 32768 : sample * 32767;
        buffer.writeInt16LE(Math.floor(sample), 44 + i * 2);
    }

    const outPath = path.join(__dirname, 'assets', filename);
    fs.writeFileSync(outPath, buffer);
    console.log(`Generated: ${filename}`);
}

function getWave(type, freq, time) {
    if (type === 'sine') return Math.sin(2 * Math.PI * freq * time);
    if (type === 'square') return Math.sign(Math.sin(2 * Math.PI * freq * time));
    if (type === 'triangle') return 2 * Math.abs(2 * (time * freq - Math.floor(time * freq + 0.5))) - 1;
    return 0;
}

function getEnvelope(time, duration, volume) {
    if (time < 0 || time >= duration) return 0;
    if (time < 0.02) return volume * (time / 0.02);
    const t_decay = time - 0.02;
    const dur_decay = duration - 0.02;
    if (dur_decay <= 0) return volume;
    return volume * Math.pow(0.001 / volume, t_decay / dur_decay);
}

function osc(type, freq, duration, startTimeOffset, volume, t) {
    const localTime = t - startTimeOffset;
    if (localTime < 0 || localTime >= duration) return 0;
    return getWave(type, freq, localTime) * getEnvelope(localTime, duration, volume);
}

// 1. Countdown
createWavFile('countdown3.wav', (t) => {
    return osc('sine', 1000, 0.15, 0, 0.5, t);
}, 0.2);

// 2. Work
createWavFile('work3.wav', (t) => {
    let out = 0;
    out += osc('triangle', 880, 0.8, 0, 0.35, t); 
    out += osc('triangle', 1108.73, 0.8, 0, 0.35, t);
    out += osc('triangle', 1318.51, 0.8, 0, 0.35, t);
    return out * 0.9;
}, 0.9);

// 3. Rest
createWavFile('rest3.wav', (t) => {
    let out = 0;
    out += osc('square', 440, 0.15, 0, 0.2, t);
    out += osc('square', 440, 0.3, 0.2, 0.2, t);
    return out;
}, 0.6, 0.4); // Reduce volume to 40% to prevent distortion

// 4. Finish
createWavFile('finish3.wav', (t) => {
    let out = 0;
    out += osc('sine', 523.25, 0.15, 0, 0.5, t);
    out += osc('sine', 659.25, 0.15, 0.15, 0.5, t);
    out += osc('sine', 783.99, 0.15, 0.3, 0.5, t);
    out += osc('sine', 1046.50, 0.8, 0.45, 0.5, t);
    return out;
}, 1.4);
