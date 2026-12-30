export default function HeroBooksIllustration() {
  return (
    <svg
      viewBox="0 0 540 420"
      className="w-full max-w-[490px] h-auto select-none"
      fill="none"
      xmlns="http://w3.org"
      aria-label="Students and educators managing school operations on stacked books"
    >
      {/* Subtle floor shadow */}
      <ellipse cx="275" cy="378" rx="205" ry="16" fill="#E2E8F0" opacity="0.75" />

      {/* Bottom Book (Deep Plum) */}
      <rect x="85" y="310" width="350" height="54" rx="10" fill="#5B2C52" />
      <rect x="102" y="318" width="320" height="38" rx="6" fill="#F8FAFC" />
      <rect x="102" y="331" width="320" height="3" fill="#CBD5E1" />
      <rect x="102" y="341" width="320" height="3" fill="#CBD5E1" />
      <path d="M85 310H108V364H85C79.5 364 75 359.5 75 354V320C75 314.5 79.5 310 85 310Z" fill="#431E3C" />

      {/* Middle Book (Teal / Emerald) */}
      <rect x="115" y="252" width="315" height="58" rx="10" fill="#0F766E" />
      <rect x="115" y="260" width="295" height="42" rx="6" fill="#F1F5F9" />
      <rect x="115" y="274" width="295" height="3" fill="#CBD5E1" />
      <rect x="115" y="285" width="295" height="3" fill="#CBD5E1" />
      {/* Bookmark ribbon */}
      <path d="M168 252H190V326L179 317L168 326V252Z" fill="#0D9488" />

      {/* Top Book (Crimson / Coral) */}
      <rect x="105" y="200" width="310" height="52" rx="10" fill="#BE185D" />
      <rect x="122" y="208" width="280" height="36" rx="5" fill="#FFF1F2" />
      <rect x="122" y="220" width="280" height="3" fill="#FECDD3" />
      <rect x="122" y="230" width="280" height="3" fill="#FECDD3" />

      {/* Giant Yellow Pencil resting on Top Book */}
      <rect x="242" y="182" width="142" height="18" rx="3" fill="#FACC15" />
      <rect x="384" y="182" width="16" height="18" rx="3" fill="#FB7185" />
      <rect x="378" y="182" width="7" height="18" fill="#94A3B8" />
      <polygon points="242,182 216,191 242,200" fill="#FDE68A" />
      <polygon points="224,188 216,191 224,194" fill="#1E293B" />

      {/* Seated Person on Top Book (with Laptop) */}
      <g>
        {/* Legs */}
        <path d="M162 186L155 248H173L182 195H194L198 248H216L212 186H162Z" fill="#1E1B4B" />
        {/* Shoes */}
        <ellipse cx="162" cy="250" rx="11" ry="6" fill="#0F172A" />
        <ellipse cx="209" cy="250" rx="11" ry="6" fill="#0F172A" />
        {/* Hoodie Torso */}
        <rect x="155" y="122" width="64" height="68" rx="22" fill="#4C1D95" />
        {/* Head & Hair */}
        <circle cx="187" cy="96" r="17" fill="#FDBA74" />
        <path d="M170 94C170 82 179 75 189 75C199 75 205 83 204 93C198 88 178 88 170 94Z" fill="#1E1B4B" />
        {/* Laptop */}
        <rect x="163" y="148" width="48" height="32" rx="4" fill="#334155" />
        <circle cx="187" cy="164" r="3" fill="#38BDF8" />
      </g>

      {/* Seated Woman at Bottom Right (with Tablet) */}
      <g>
        {/* Skirt / Trousers */}
        <path d="M352 318C332 325 325 352 332 364H402C406 346 396 322 376 318H352Z" fill="#31102F" />
        {/* Mustard Top */}
        <path d="M352 268C352 256 362 248 374 248C386 248 395 256 395 268L398 318H350L352 268Z" fill="#F59E0B" />
        {/* Head & Flowing Hair */}
        <path d="M354 234C354 216 368 206 382 210C396 214 402 232 396 254H352L354 234Z" fill="#1E1B4B" />
        <circle cx="373" cy="228" r="14" fill="#FDBA74" />
        {/* Tablet */}
        <rect x="336" y="274" width="34" height="24" rx="4" transform="rotate(-10 336 274)" fill="#1E293B" />
        <circle cx="352" cy="285" r="2.5" fill="#34D399" />
      </g>
    </svg>
  );
}
