<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;

class MediaService
{
    public const MAX_IMAGE_KB = 10240; // 10 MB
    public const MAX_VIDEO_KB = 15360; // 15 MB
    public const MAX_IMAGES_COUNT = 12;
    public const MAX_VIDEOS_COUNT = 4;
    public const MAX_IMAGE_WIDTH = 1920;
    public const WEBP_QUALITY = 82;

    /**
     * Store and optimize uploaded images (resize <= 1920px width, convert to WebP via GD when possible).
     *
     * @return array<int, string>
     */
    public function storeOptimizedImages(Request $request, string $field, string $directory): array
    {
        if (! $request->hasFile($field)) {
            return [];
        }

        $targetDir = public_path($directory);
        if (! is_dir($targetDir)) {
            mkdir($targetDir, 0755, true);
        }

        $paths = [];
        foreach ((array) $request->file($field) as $file) {
            if (! $file instanceof UploadedFile || ! $file->isValid()) {
                continue;
            }

            $storedFilename = $this->optimizeAndSaveImage($file, $targetDir);
            $paths[] = '/'.trim($directory, '/').'/'.$storedFilename;
        }

        return $paths;
    }

    /**
     * Store newly uploaded images and merge them with existing images in exact requested order.
     *
     * @param  array<int, string>  $existingImages
     * @return array<int, string>
     */
    public function mergeOrderedImages(Request $request, array $existingImages, string $directory): array
    {
        $uploaded = $this->storeOptimizedImages($request, 'new_images', $directory);

        $rawOrder = $request->input('image_order');
        if (is_string($rawOrder) && $rawOrder !== '') {
            $order = json_decode($rawOrder, true);
            if (is_array($order) && ! empty($order)) {
                $ordered = [];
                $usedNewIndices = [];

                foreach ($order as $entry) {
                    if (! is_array($entry)) {
                        continue;
                    }
                    $type = $entry['type'] ?? null;
                    if ($type === 'existing' && ! empty($entry['path']) && is_string($entry['path'])) {
                        $ordered[] = $entry['path'];
                    } elseif ($type === 'new' && isset($entry['index'])) {
                        $idx = (int) $entry['index'];
                        if (isset($uploaded[$idx])) {
                            $ordered[] = $uploaded[$idx];
                            $usedNewIndices[$idx] = true;
                        }
                    }
                }

                foreach ($uploaded as $idx => $path) {
                    if (! isset($usedNewIndices[$idx])) {
                        $ordered[] = $path;
                    }
                }

                return array_values($ordered);
            }
        }

        return array_values(array_merge($existingImages, $uploaded));
    }

    /**
     * Store uploaded videos directly after validation.
     *
     * @return array<int, string>
     */
    public function storeVideos(Request $request, string $field, string $directory): array
    {
        if (! $request->hasFile($field)) {
            return [];
        }

        $targetDir = public_path($directory);
        if (! is_dir($targetDir)) {
            mkdir($targetDir, 0755, true);
        }

        $paths = [];
        foreach ((array) $request->file($field) as $file) {
            if (! $file instanceof UploadedFile || ! $file->isValid()) {
                continue;
            }

            $ext = strtolower($file->getClientOriginalExtension());
            $filename = time().'_'.uniqid().'.'.$ext;
            $file->move($targetDir, $filename);
            $paths[] = '/'.trim($directory, '/').'/'.$filename;
        }

        return $paths;
    }

    protected function optimizeAndSaveImage(UploadedFile $file, string $targetDir): string
    {
        $ext = strtolower($file->getClientOriginalExtension());
        $baseName = time().'_'.uniqid();

        // Keep GIFs untouched to preserve animation, or if GD WebP is unavailable
        if ($ext === 'gif' || ! function_exists('imagewebp')) {
            $filename = $baseName.'.'.$ext;
            $file->move($targetDir, $filename);

            return $filename;
        }

        $realPath = $file->getRealPath();
        $source = match ($ext) {
            'jpg', 'jpeg' => @imagecreatefromjpeg($realPath),
            'png' => @imagecreatefrompng($realPath),
            'webp' => @imagecreatefromwebp($realPath),
            default => false,
        };

        if (! $source) {
            $filename = $baseName.'.'.$ext;
            $file->move($targetDir, $filename);

            return $filename;
        }

        $width = imagesx($source);
        $height = imagesy($source);

        if ($width > self::MAX_IMAGE_WIDTH && $height > 0) {
            $newHeight = (int) round(($height / $width) * self::MAX_IMAGE_WIDTH);
            $resized = imagecreatetruecolor(self::MAX_IMAGE_WIDTH, $newHeight);
            imagealphablending($resized, false);
            imagesavealpha($resized, true);
            imagecopyresampled($resized, $source, 0, 0, 0, 0, self::MAX_IMAGE_WIDTH, $newHeight, $width, $height);
            imagedestroy($source);
            $source = $resized;
        } else {
            imagepalettetotruecolor($source);
            imagealphablending($source, true);
            imagesavealpha($source, true);
        }

        $webpFilename = $baseName.'.webp';
        $saved = @imagewebp($source, $targetDir.DIRECTORY_SEPARATOR.$webpFilename, self::WEBP_QUALITY);
        imagedestroy($source);

        if ($saved) {
            return $webpFilename;
        }

        $fallback = $baseName.'.'.$ext;
        $file->move($targetDir, $fallback);

        return $fallback;
    }
}

