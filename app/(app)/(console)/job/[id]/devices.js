// Screen sizes in points (iOS) / dp (Android), i.e. the CSS viewport an app sees. Android values are the
// default display-size setting. Safe areas: top = status bar / cutout, bottom = home indicator / gesture bar.
export const DEVICES = [
  { group: 'iPhone', id: 'iphone-17-pro-max', name: 'iPhone 17 Pro Max', w: 440, h: 956, radius: 62, cut: 'island', top: 62, bottom: 34 },
  { group: 'iPhone', id: 'iphone-17-pro', name: 'iPhone 17 Pro', w: 402, h: 874, radius: 58, cut: 'island', top: 62, bottom: 34 },
  { group: 'iPhone', id: 'iphone-air', name: 'iPhone Air', w: 420, h: 912, radius: 60, cut: 'island', top: 62, bottom: 34 },
  { group: 'iPhone', id: 'iphone-17', name: 'iPhone 17', w: 402, h: 874, radius: 58, cut: 'island', top: 62, bottom: 34 },
  { group: 'iPhone', id: 'iphone-16', name: 'iPhone 16', w: 393, h: 852, radius: 55, cut: 'island', top: 59, bottom: 34 },
  { group: 'iPhone', id: 'iphone-16e', name: 'iPhone 16e', w: 390, h: 844, radius: 47, cut: 'notch', top: 47, bottom: 34 },
  { group: 'Samsung Galaxy', id: 'galaxy-s25-ultra', name: 'Galaxy S25 Ultra', w: 412, h: 891, radius: 22, cut: 'punch', top: 36, bottom: 24 },
  { group: 'Samsung Galaxy', id: 'galaxy-s25-plus', name: 'Galaxy S25+', w: 384, h: 832, radius: 38, cut: 'punch', top: 36, bottom: 24 },
  { group: 'Samsung Galaxy', id: 'galaxy-s25', name: 'Galaxy S25', w: 360, h: 780, radius: 38, cut: 'punch', top: 36, bottom: 24 },
  { group: 'Samsung Galaxy', id: 'galaxy-a56', name: 'Galaxy A56', w: 412, h: 915, radius: 32, cut: 'punch', top: 36, bottom: 24 },
  { group: 'Google Pixel', id: 'pixel-10-pro-xl', name: 'Pixel 10 Pro XL', w: 412, h: 915, radius: 44, cut: 'punch', top: 40, bottom: 24 },
  { group: 'Google Pixel', id: 'pixel-10-pro', name: 'Pixel 10 Pro', w: 410, h: 914, radius: 44, cut: 'punch', top: 40, bottom: 24 },
  { group: 'Google Pixel', id: 'pixel-10', name: 'Pixel 10', w: 412, h: 923, radius: 44, cut: 'punch', top: 40, bottom: 24 },
  { group: 'Google Pixel', id: 'pixel-9a', name: 'Pixel 9a', w: 412, h: 915, radius: 36, cut: 'punch', top: 40, bottom: 24 },
  { group: 'iPad', id: 'ipad-pro-13', name: 'iPad Pro 13″', w: 1032, h: 1376, radius: 18, cut: 'none', top: 24, bottom: 20, tablet: true },
  { group: 'iPad', id: 'ipad-air-11', name: 'iPad Air 11″', w: 820, h: 1180, radius: 18, cut: 'none', top: 24, bottom: 20, tablet: true },
  { group: 'iPad', id: 'ipad-mini', name: 'iPad mini', w: 744, h: 1133, radius: 21, cut: 'none', top: 24, bottom: 20, tablet: true },
];
export const DEFAULT_DEVICE = 'iphone-17-pro';
export const deviceById = id => DEVICES.find(d => d.id === id) || DEVICES.find(d => d.id === DEFAULT_DEVICE);
