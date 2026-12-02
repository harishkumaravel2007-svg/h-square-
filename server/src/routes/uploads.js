import express from 'express';
import multer from 'multer';
import path from 'node:path';
import { supabase, STORAGE_BUCKET } from '../supabase.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

// Memory storage -> uploaded directly to Supabase Storage (no temporary local filesystem paths)
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.png', '.jpg', '.jpeg', '.svg', '.webp', '.pdf'];
  const allowedMimetypes = [
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/svg+xml',
    'application/pdf'
  ];

  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext) && allowedMimetypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type or MIME type. Only PNG, JPG, JPEG, SVG, WEBP, and PDF files are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

const router = express.Router();

async function uploadToSupabaseStorage(file) {
  const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
  const ext = path.extname(file.originalname).toLowerCase();
  const cleanBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `${cleanBase}-${uniqueSuffix}${ext}`;
  const objectPath = `uploads/${filename}`;

  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(objectPath, file.buffer, {
      contentType: file.mimetype,
      upsert: false
    });

  if (error) {
    throw new Error(`Supabase Storage upload failed: ${error.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(objectPath);

  if (!publicUrlData?.publicUrl) {
    throw new Error('Failed to generate public URL for uploaded asset.');
  }

  return {
    url: publicUrlData.publicUrl,
    filename,
    storagePath: objectPath,
    originalName: file.originalname,
    size: file.size
  };
}

// Single file upload
router.post('/', requireAdmin, upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'No file was uploaded.' });
  }

  try {
    const uploaded = await uploadToSupabaseStorage(req.file);
    res.json({
      success: true,
      message: 'File uploaded to Supabase Storage successfully.',
      ...uploaded
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Multiple files upload
router.post('/multiple', requireAdmin, upload.array('files', 10), async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, error: 'No files were uploaded.' });
  }

  try {
    const uploadedFiles = await Promise.all(req.files.map(uploadToSupabaseStorage));
    res.json({
      success: true,
      message: `${uploadedFiles.length} files uploaded to Supabase Storage successfully.`,
      files: uploadedFiles
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Delete uploaded image from Supabase Storage
router.delete('/:filename', requireAdmin, async (req, res) => {
  const safeFilename = path.basename(req.params.filename);
  const objectPath = `uploads/${safeFilename}`;

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .remove([objectPath]);

  if (error) {
    return res.status(500).json({ success: false, error: `Failed to delete file from Supabase Storage: ${error.message}` });
  }
  if (!data || data.length === 0) {
    return res.status(404).json({ success: false, error: 'File not found in storage.' });
  }

  res.json({ success: true, message: 'File deleted from Supabase Storage successfully.' });
});

export default router;
