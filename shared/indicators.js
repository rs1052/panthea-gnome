// SPDX-License-Identifier: GPL-3.0-or-later

// Select a prominent icon accent, not an average of unrelated hues.
// Respect rowstride, RGB images and transparent pixels explicitly.
export function dominantColor(image) {
    const pixels = image.get_pixels();
    const channels = image.n_channels;
    const {width, height, rowstride, has_alpha: hasAlpha} = image;
    const palette = Array.from({length: 12}, () => ({rgb: [0, 0, 0], weight: 0, coverage: 0}));
    let visible = 0;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const offset = y * rowstride + x * channels;
            const red = pixels[offset];
            const green = pixels[offset + 1];
            const blue = pixels[offset + 2];
            const alpha = hasAlpha ? pixels[offset + 3] / 255 : 1;
            if (!alpha)
                continue;
            visible += alpha;
            const max = Math.max(red, green, blue);
            const delta = max - Math.min(red, green, blue);
            // Relative saturation alone exaggerates tiny tints in dark grays.
            if (delta < 40 || delta / max < 0.25)
                continue;
            let hue;
            if (max === red)
                hue = (green - blue) / delta;
            else if (max === green)
                hue = (blue - red) / delta + 2;
            else
                hue = (red - green) / delta + 4;
            // Round into 30-degree groups, keeping reds across the hue wrap together.
            const group = palette[(Math.round(hue * 2) + 12) % 12];
            const relevance = alpha * delta / 255;
            group.rgb[0] += red * relevance;
            group.rgb[1] += green * relevance;
            group.rgb[2] += blue * relevance;
            group.weight += relevance;
            group.coverage += alpha;
        }
    }
    if (!visible)
        return null;
    // A thin accent can qualify, but isolated tinted edge pixels should not.
    let group = {weight: 0};
    for (const candidate of palette) {
        if (candidate.coverage >= visible * 0.005 && candidate.weight > group.weight)
            group = candidate;
    }
    // Neutral icons use the native dot's theme-aware foreground color.
    if (!group.weight)
        return null;

    const rgb = group.rgb.map(value => value / group.weight);
    const max = Math.max(...rgb);
    const min = Math.min(...rgb);
    const delta = max - min;
    const saturation = 0.65;
    // Preserve hue while normalizing saturation and brightness.
    const result = rgb.map(value => Math.round(255 * 0.9 *
        (1 - saturation + saturation * (value - min) / delta)));
    return `rgb(${result.join(',')})`;
}
