const ffmpeg = require('fluent-ffmpeg');
const fs = require('fs');
require('dotenv').config();

if (process.env.FFMPEG_PATH) {
  ffmpeg.setFfmpegPath(process.env.FFMPEG_PATH);
}

const extractMetadata = (filepath) => {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filepath, (err, metadata) => {
      if (err) {
        // Gracefully handle if ffprobe fails
        resolve({});
        return;
      }

      try {
        const format = metadata.format || {};
        const streams = metadata.streams || [];

        const videoStream = streams.find(s => s.codec_type === 'video');
        const audioStream = streams.find(s => s.codec_type === 'audio');

        const result = {
          duration: format.duration ? Math.round(format.duration) : null,
          bitrate: format.bit_rate ? parseInt(format.bit_rate) : null,
          width: videoStream ? videoStream.width : null,
          height: videoStream ? videoStream.height : null,
          codec_video: videoStream ? videoStream.codec_name : null,
          codec_audio: audioStream ? audioStream.codec_name : null,
          frame_rate: videoStream && videoStream.r_frame_rate ? videoStream.r_frame_rate : null
        };

        resolve(result);
      } catch (err) {
        resolve({});
      }
    });
  });
};

module.exports = {
  extractMetadata
};
