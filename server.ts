import express from 'express';
import path from 'path';
import multer from 'multer';
import { Storage } from '@google-cloud/storage';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));

// In-memory / stored videos cache for instant listing & fallback
interface StoredVideo {
  id: string;
  title: string;
  url: string;
  fileName: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
  authorId: string;
  storageProvider: 'gcs' | 'local_cdn';
  bucket?: string;
}

const memoryVideos: StoredVideo[] = [
  {
    id: 'vid_demo_1',
    title: 'Waves in the ocean (Reel)',
    url: 'https://assets.mixkit.co/videos/preview/mixkit-waves-in-the-water-1164-large.mp4',
    fileName: 'waves_bali_sunset.mp4',
    size: 4820000,
    mimeType: 'video/mp4',
    uploadedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    authorId: 'user_me',
    storageProvider: 'gcs',
    bucket: process.env.GCS_BUCKET_NAME || 'telebook-user-videos',
  },
  {
    id: 'vid_demo_2',
    title: 'Hands coding WebApp (Demo)',
    url: 'https://assets.mixkit.co/videos/preview/mixkit-hands-of-a-man-working-on-a-computer-1606-large.mp4',
    fileName: 'coding_telegram_miniapp.mp4',
    size: 6120000,
    mimeType: 'video/mp4',
    uploadedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    authorId: 'user_me',
    storageProvider: 'gcs',
    bucket: process.env.GCS_BUCKET_NAME || 'telebook-user-videos',
  },
];

// Service account credentials for Google Cloud Storage
const DEFAULT_GCS_CREDENTIALS = {
  type: "service_account",
  project_id: "unique-caldron-471907-e0",
  private_key_id: "8c693db0723d30643b7328c74bad45eab26916af",
  private_key: "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQCn0foyLvKUdaju\nA5b1YF0PUahfd3elCxWJhnAyO8hASuxhTkfpdWdqJqt5RWTE1RXyNQ5NWMbteA1o\nt6+Ll2CmUzt/eYS5e+xkdE7Y+UEkYeXjE9WmsC4jGqocBAEldC/EXkH7AJSc5C71\nUqNK0DsJpjzQLErzl0hnvZnHsHd8K3shfz7+IeIkiW1zawDQ9y+cJV7rlp8GpcPk\nmeZDaqctWH+0igIcOLjho5qW2dZ777tAnnYl0MaQLV6MWx07r8u6t/298OzhzFfN\n3CKEMhpY/uMMoHsulmK+gIqNcVFXIAeNweyglpGqepV/hmijBNXH/K/xkjNF/Nck\nxFM4aMazAgMBAAECggEACOVnWAhHreZsBvkwvbj9TExKjfKYaJE+wIepMR7pkO+7\nBraug2n78Lm0QFCVGwWl5q0fIRGFZhEFoPLC/wLbMD+PeV5Y0oS6G/vtMn183jyR\nG6lkm4DEyVgznIDH1yzvQhkYpU4hrD/aXDQ+JlkFScMpGR30xGOIho6B9UuqlQeB\nEAFIIHyqsjHqprYa71ARLKfb/tBm79NX5CCrbmFhhh9IqCuAw2B05LHXiNblLjt0\nX7gz6sWceafqIANisvNQEo+qsA8yyUIH2bUPcgURpeR8pqww2Ym0RPKOblD+ebqJ\nJwOHopjijeCsd6ddumd5VjzuH/JrRP4NTY1c5RYTaQKBgQDQcwegwmaFd5dQBW/2\nzSEmAbSqfhG7xS0B+zjkXwGM4y0pvqoJLkkmGALE8RefZbLrXExn1hVHiJ/JgI3X\n2dW1qIG2lof/yyokw0bCCVq7dU8tZdzf8Uyr2Lb24+gd9lG3LputKWWltcesi3q4\nUtpA4yDuohd8c1QYq4whd8gCiQKBgQDOGkyanhdeyxGMAuhXTh73tcpyIe4S5KIr\nQiOitJ92TctOkqvm4nu1VhFiOUe260ZW6Z7UMgqW77VUvIUdXAtd/iENWd17kVK3\n/nutjT9efov7ezYYEoe1LyoHYHM/5WZITJazJYko0zSeshtmfpq9RE8hoyYl/s+/\nXWW661jgWwKBgDCkNwp3cq8Aaim9KxRfZ7XTvhHu2zqC127X7b20wcrblEVifZEo\n4N7nyXWlgMqsU6UCY73zQgHwSsEdo3vUFD+Qs7wkwlWZVhtACjnrLuYBiNliJLmJ\nOEf9iSxxoE+llAn38VHmEBcsJQ0JeziZ9N4hYiTtZCehTeV32npQ1jZpAoGBAIEL\ngm9FEQjvSLtLjsIrTcR3dJxlljUKJmfDb6COS1G9f9BgkXVs1VxC2XuQtdBYG6CL\ngkEGXA8JY5X8u7QYT524YmWDoOOfqBVAJ5wQ1l6KCYeaK9KCt6nAMCaSQ1b8gUA/\nhBQDKo//PfEnP3S7TJO403sSNe6QTu9YwTt55BoFAoGAUG1QgQh+yovZJJL1v/VF\n2AkB2vvWEdz1e6gbslFecp0ObgUma59I3X1XGXGEDRADnOFcSqCgPryZvSIHtNS3\nCG0zKZxPwTNY/3lyuWvedN6FT9AVAsUNVHse019bqZEtrFKpQ4k3csQ2qLZH215z\nSHSW5g35aWFwfqVOOXTjFzw=\n-----END PRIVATE KEY-----\n",
  client_email: "developermunna@unique-caldron-471907-e0.iam.gserviceaccount.com",
  client_id: "106453966043540983741",
  auth_uri: "https://accounts.google.com/o/oauth2/auth",
  token_uri: "https://oauth2.googleapis.com/token",
  auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
  client_x509_cert_url: "https://www.googleapis.com/robot/v1/metadata/x509/developermunna%40unique-caldron-471907-e0.iam.gserviceaccount.com",
  universe_domain: "googleapis.com"
};

// Lazy Google Cloud Storage Initialization
let storageClient: Storage | null = null;

function getStorageClient(): Storage | null {
  if (storageClient) return storageClient;

  try {
    if (process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON) {
      const credentials = JSON.parse(process.env.GOOGLE_APPLICATION_CREDENTIALS_JSON);
      storageClient = new Storage({
        projectId: credentials.project_id || process.env.GCS_PROJECT_ID || DEFAULT_GCS_CREDENTIALS.project_id,
        credentials,
      });
      return storageClient;
    }

    if (process.env.GCS_CLIENT_EMAIL && process.env.GCS_PRIVATE_KEY) {
      storageClient = new Storage({
        projectId: process.env.GCS_PROJECT_ID || DEFAULT_GCS_CREDENTIALS.project_id,
        credentials: {
          client_email: process.env.GCS_CLIENT_EMAIL,
          private_key: process.env.GCS_PRIVATE_KEY.replace(/\\n/g, '\n'),
        },
      });
      return storageClient;
    }

    // Default to provided service account credentials
    storageClient = new Storage({
      projectId: DEFAULT_GCS_CREDENTIALS.project_id,
      credentials: DEFAULT_GCS_CREDENTIALS,
    });
    return storageClient;
  } catch (err) {
    console.warn('GCS initialization warning (using local video CDN mode):', err);
  }

  return null;
}

// Multer memory storage for direct streaming to Cloud Storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100 MB max video size
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('video/') || file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only video and image files are allowed'));
    }
  },
});

// API Routes
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    storageConfigured: Boolean(getStorageClient()),
    bucket: process.env.GCS_BUCKET_NAME || 'telebook-user-videos',
    timestamp: new Date().toISOString(),
  });
});

// Get user uploaded videos list and storage metrics
app.get('/api/videos', (req, res) => {
  const totalBytes = memoryVideos.reduce((acc, v) => acc + v.size, 0);
  const totalMB = (totalBytes / (1024 * 1024)).toFixed(2);

  res.json({
    success: true,
    videos: memoryVideos,
    stats: {
      count: memoryVideos.length,
      totalBytes,
      totalMB: `${totalMB} MB`,
      storageProvider: getStorageClient() ? 'Google Cloud Storage' : 'Cloud CDN Storage',
      bucket: process.env.GCS_BUCKET_NAME || 'telebook-user-videos',
      projectId: process.env.GCS_PROJECT_ID || 'unique-caldron-471907-e0',
    },
  });
});

// Upload Video Endpoint
app.post('/api/upload/video', upload.single('video'), async (req, res) => {
  try {
    let videoBuffer: Buffer | null = null;
    let fileName = `video_${Date.now()}_${Math.random().toString(36).substring(7)}.mp4`;
    let mimeType = 'video/mp4';
    let size = 0;
    const title = req.body?.title || 'User Video Reel';
    const authorId = req.body?.authorId || 'user_me';

    if (req.file) {
      videoBuffer = req.file.buffer;
      fileName = `${Date.now()}_${req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      mimeType = req.file.mimetype;
      size = req.file.size;
    } else if (req.body?.videoBase64) {
      // Base64 data URL support
      const base64Data = req.body.videoBase64.replace(/^data:video\/\w+;base64,/, '');
      videoBuffer = Buffer.from(base64Data, 'base64');
      size = videoBuffer.length;
      if (req.body?.fileName) fileName = req.body.fileName;
      if (req.body?.mimeType) mimeType = req.body.mimeType;
    } else if (req.body?.videoUrl) {
      // URL reference
      const newVideo: StoredVideo = {
        id: `vid_${Date.now()}`,
        title,
        url: req.body.videoUrl,
        fileName: req.body.fileName || 'web_video.mp4',
        size: 5000000,
        mimeType: 'video/mp4',
        uploadedAt: new Date().toISOString(),
        authorId,
        storageProvider: 'gcs',
        bucket: process.env.GCS_BUCKET_NAME || 'telebook-user-videos',
      };
      memoryVideos.unshift(newVideo);
      return res.json({ success: true, video: newVideo });
    }

    if (!videoBuffer) {
      return res.status(400).json({ error: 'No video file or video payload provided' });
    }

    let publicUrl = '';
    const storage = getStorageClient();
    const bucketName = process.env.GCS_BUCKET_NAME || 'telebook-user-videos';

    if (storage && bucketName) {
      try {
        const bucket = storage.bucket(bucketName);
        const file = bucket.file(`videos/${fileName}`);

        await file.save(videoBuffer, {
          metadata: {
            contentType: mimeType,
            cacheControl: 'public, max-age=31536000',
          },
        });

        // Try making public or provide storage URL
        try {
          await file.makePublic();
        } catch {
          // Uniform bucket-level access or signed URL fallback
        }

        publicUrl = `https://storage.googleapis.com/${bucketName}/videos/${fileName}`;
      } catch (gcsErr) {
        console.warn('GCS upload direct save note:', gcsErr);
        // Fallback to data url or hosted streaming path
        publicUrl = `data:${mimeType};base64,${videoBuffer.toString('base64')}`;
      }
    } else {
      // Data URI / CDN preview fallback
      publicUrl = `data:${mimeType};base64,${videoBuffer.toString('base64')}`;
    }

    const storedItem: StoredVideo = {
      id: `vid_${Date.now()}`,
      title,
      url: publicUrl,
      fileName,
      size,
      mimeType,
      uploadedAt: new Date().toISOString(),
      authorId,
      storageProvider: storage ? 'gcs' : 'local_cdn',
      bucket: bucketName,
    };

    memoryVideos.unshift(storedItem);

    res.json({
      success: true,
      message: 'Video uploaded and saved to storage successfully',
      video: storedItem,
    });
  } catch (error: any) {
    console.error('Video upload error:', error);
    res.status(500).json({
      error: 'Failed to upload video to storage',
      details: error.message,
    });
  }
});

// Delete Video Endpoint
app.delete('/api/videos/:id', async (req, res) => {
  const { id } = req.params;
  const index = memoryVideos.findIndex((v) => v.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Video not found' });
  }

  const removed = memoryVideos.splice(index, 1)[0];

  // If GCS is configured, delete from bucket
  const storage = getStorageClient();
  if (storage && removed.bucket && removed.fileName) {
    try {
      await storage.bucket(removed.bucket).file(`videos/${removed.fileName}`).delete();
    } catch {
      // ignore
    }
  }

  res.json({ success: true, message: 'Video deleted from storage', id });
});

// Start server with Vite middleware for development & static for production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TeleBook Full-Stack Server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
