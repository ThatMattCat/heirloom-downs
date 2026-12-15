// Independent axes let riders hold full pace while making small corrections.
function axis(offset, radius) {
  const fraction = Math.min(1, Math.abs(offset) / radius);
  return fraction <= 0.16 ? 0 : Math.sign(offset) * (fraction - 0.16) / 0.84;
}

export function stickInput(dx, dy, radius) {
  const x = axis(dx, radius),
    y = axis(dy, radius);
  return {
    left: Math.max(0, -x),
    right: Math.max(0, x),
    up: Math.max(0, -y),
    down: Math.max(0, y),
  };
}
