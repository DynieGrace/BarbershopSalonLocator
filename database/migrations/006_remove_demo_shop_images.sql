USE mati_groom_glow;

-- Remove the old synthetic demo images so public pages only show real owner uploads
-- or the neutral default placeholder.
DELETE FROM shop_images
WHERE image_path LIKE 'images/shops/%';
