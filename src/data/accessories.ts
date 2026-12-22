/**
 * Built-in accessory catalog. Every image in the project's `pics/` folder is
 * bundled by Vite and shown as a one-click option for image2. Drop a new
 * JPEG/PNG/WebP into `pics/` and rebuild to add it; give it a Vietnamese
 * label in ACCESSORY_LABELS (otherwise the filename is used).
 */

export interface Accessory {
  id: string;
  label: string;
  filename: string;
  url: string;
}

const ACCESSORY_LABELS: Record<string, string> = {
  hat: 'Mũ fedora cói',
  'hat-2': 'Mũ lưỡi trai xanh',
  'khau-trang': 'Khẩu trang đen',
  sunglasses: 'Kính râm thể thao',
};

const modules = import.meta.glob<string>('../../pics/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  query: '?url',
  import: 'default',
});

function prettify(id: string): string {
  const text = id.replace(/[-_]+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const ACCESSORIES: Accessory[] = Object.entries(modules)
  .map(([path, url]) => {
    const filename = path.split('/').pop() ?? path;
    const id = filename.replace(/\.[^.]+$/, '');
    return { id, label: ACCESSORY_LABELS[id] ?? prettify(id), filename, url };
  })
  .sort((a, b) => a.label.localeCompare(b.label, 'vi'));
