import React from 'react';
import { Image } from 'react-native';

/**
 * v1.5.12-demo: the Instagram app icon exactly as on the dealer's phone (cropped from Gaurav's screenshot: box
 * x 102–250, y 304–452 of the 1080×2340 capture, 148×148, rounded-square alpha mask). Drawn as-is: square aspect,
 * no tint. Callers decide when (config/demo.ts DEMO_INSTAGRAM_ICON); `dim` for a disabled control.
 */
const SRC = require('../../assets/brand/instagram-icon.png');
export function InstagramMark({ size = 22, dim = false }: { size?: number; dim?: boolean }) {
  return <Image source={SRC} accessibilityIgnoresInvertColors importantForAccessibility="no" style={{ width: size, height: size, opacity: dim ? 0.45 : 1, flexShrink: 0 }} resizeMode="contain" />;
}
