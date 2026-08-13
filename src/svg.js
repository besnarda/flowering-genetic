/* ---------------- RENDU FLEUR SVG ---------------- */

function shade(hex, amt) {
  //console.log(hex);
  if (hex === undefined) {
    console.error('shade() reçoit undefined');
    console.trace();
    return '#808080';
  }

  const c = hex.replace('#', '');
  const num = parseInt(c, 16);

  let r = Math.max(0, Math.min(255, (num >> 16) + amt));
  let g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amt));
  let b = Math.max(0, Math.min(255, (num & 0xff) + amt));

  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
}

export function flowerSVG(ph, progress = 1, sizePx = 100) {
  const scale = (0.5 + ph.traits.size.score * 0.11) * (0.1 + 0.9 * progress);
  const petals = ph.traits.shape.label === 'rond' ? 7 : 6;
  const color = ph.traits.color.colorHex;

  let petalShapes = '';
  for (let i = 0; i < petals; i++) {
    const angle = i * (360 / petals);
    if (ph.traits.shape.label === 'rond') {
      petalShapes += `<g transform="rotate(${angle} 60 60)"><ellipse cx="60" cy="40" rx="10" ry="17" fill="${color}" stroke="${shade(color, -40)}" stroke-width="1" opacity="0.96"/></g>`;
    } else {
      petalShapes += `<g transform="rotate(${angle} 60 60)"><polygon points="60,32 68,58 60,66 52,58" fill="${color}" stroke="${shade(color, -40)}" stroke-width="1" opacity="0.96"/></g>`;
    }
  }

  const stemTopY = 100 - 40 * progress;

  // Feuilles : point de pivot fixe SUR la tige, l'ellipse est dessinée pour toucher ce point
  const leafHingeX = 60;
  const leafHingeY = 100 - 8 * progress;   // reste bas, proche de la base (100 -> 92)
  const leafScale = 0.25 + 0.75 * progress; // grossit avec la croissance
  const leafRx = 9 * leafScale;
  const leafRy = 4 * leafScale;
  const leafRotate = 20;                    // angle d'ouverture

  // Le centre de l'ellipse est décalé de +/- rx par rapport au pivot :
  // son bord interne tombe donc TOUJOURS exactement sur (leafHingeX, leafHingeY)
  const leaves = `
    <g transform="rotate(${-leafRotate} ${leafHingeX} ${leafHingeY})">
      <ellipse cx="${leafHingeX - leafRx}" cy="${leafHingeY}" rx="${leafRx}" ry="${leafRy}" fill="#5e7c52"/>
    </g>
    <g transform="rotate(${leafRotate} ${leafHingeX} ${leafHingeY})">
      <ellipse cx="${leafHingeX + leafRx}" cy="${leafHingeY}" rx="${leafRx}" ry="${leafRy}" fill="#5e7c52"/>
    </g>
  `;

  const stem = `
    <line x1="60" y1="100" x2="60" y2="${stemTopY}" stroke="#3a5031" stroke-width="4" stroke-linecap="round"/>
    ${leaves}
  `;

  return `<svg viewBox="0 0 120 120" width="${sizePx}" height="${sizePx}" xmlns="http://www.w3.org/2000/svg">
    ${stem}
    <g transform="translate(60 ${stemTopY}) scale(${scale}) translate(-60 -60)" opacity="${0.25 + 0.75 * progress}">
      ${petalShapes}
      <circle cx="60" cy="60" r="11" fill="${shade(color, -55)}" />
    </g>
  </svg>`;
}

export function progressRingSVG(progress) {
  const r = 46,
    c = 2 * Math.PI * r,
    off = c * (1 - progress);
  return `<svg class="ring" viewBox="0 0 100 100" style="position:absolute; inset:0; pointer-events:none;">
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="rgba(239,230,211,.18)" stroke-width="4"/>
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="#e2b854" stroke-width="4" stroke-linecap="round"
      stroke-dasharray="${c}" stroke-dashoffset="${off}" transform="rotate(-90 50 50)"/>
  </svg>`;
}
