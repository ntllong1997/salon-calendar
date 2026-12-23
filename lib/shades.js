// One nail polish colour per tech. `solid` is a client in the chair, `tint` a
// booking, `outline` a spot that could still move, `bottle` the picture.
export const SHADES = [
    { bottle: 'fill-[#c4122f]', solid: 'bg-[#c4122f] border-[#c4122f] text-white', tint: 'bg-[color-mix(in_srgb,#c4122f_20%,var(--paper))] border-[#c4122f]', outline: 'border-[#c4122f]' },
    { bottle: 'fill-[#f28aa8]', solid: 'bg-[#f28aa8] border-[#f28aa8] text-deep', tint: 'bg-[color-mix(in_srgb,#f28aa8_20%,var(--paper))] border-[#f28aa8]', outline: 'border-[#f28aa8]' },
    { bottle: 'fill-[#0f6f73]', solid: 'bg-[#0f6f73] border-[#0f6f73] text-white', tint: 'bg-[color-mix(in_srgb,#0f6f73_20%,var(--paper))] border-[#0f6f73]', outline: 'border-[#0f6f73]' },
    { bottle: 'fill-[#f0a92e]', solid: 'bg-[#f0a92e] border-[#f0a92e] text-deep', tint: 'bg-[color-mix(in_srgb,#f0a92e_20%,var(--paper))] border-[#f0a92e]', outline: 'border-[#f0a92e]' },
    { bottle: 'fill-[#5a3a8c]', solid: 'bg-[#5a3a8c] border-[#5a3a8c] text-white', tint: 'bg-[color-mix(in_srgb,#5a3a8c_20%,var(--paper))] border-[#5a3a8c]', outline: 'border-[#5a3a8c]' },
    { bottle: 'fill-[#8a4b35]', solid: 'bg-[#8a4b35] border-[#8a4b35] text-white', tint: 'bg-[color-mix(in_srgb,#8a4b35_20%,var(--paper))] border-[#8a4b35]', outline: 'border-[#8a4b35]' },
    { bottle: 'fill-[#2b5fa8]', solid: 'bg-[#2b5fa8] border-[#2b5fa8] text-white', tint: 'bg-[color-mix(in_srgb,#2b5fa8_20%,var(--paper))] border-[#2b5fa8]', outline: 'border-[#2b5fa8]' },
    { bottle: 'fill-[#e8623d]', solid: 'bg-[#e8623d] border-[#e8623d] text-deep', tint: 'bg-[color-mix(in_srgb,#e8623d_20%,var(--paper))] border-[#e8623d]', outline: 'border-[#e8623d]' },
    { bottle: 'fill-[#4d7a3a]', solid: 'bg-[#4d7a3a] border-[#4d7a3a] text-white', tint: 'bg-[color-mix(in_srgb,#4d7a3a_20%,var(--paper))] border-[#4d7a3a]', outline: 'border-[#4d7a3a]' },
    { bottle: 'fill-[#8f8a94]', solid: 'bg-[#8f8a94] border-[#8f8a94] text-deep', tint: 'bg-[color-mix(in_srgb,#8f8a94_20%,var(--paper))] border-[#8f8a94]', outline: 'border-[#8f8a94]' },
];

export const shadeOf = (person) => SHADES[person.color % SHADES.length];
