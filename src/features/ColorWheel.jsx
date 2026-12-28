/* eslint-disable react/prop-types */
import styled from "styled-components";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { COLORS, clamp } from "./scheduleUtils";

const WHEEL = 168;
const PANEL_WIDTH = WHEEL + 30; // wheel + padding + border
const PANEL_HEIGHT = PANEL_WIDTH + 44; // + hex field

// The wheel runs from white in the middle to these colours at the rim. The rim
// is kept light so the dark text on blocks and notes stays readable.
const RIM_MAX = 248;
const RIM_MIN = 129;
const RIM = [
  [RIM_MAX, RIM_MIN, RIM_MIN],
  [RIM_MAX, RIM_MAX, RIM_MIN],
  [RIM_MIN, RIM_MAX, RIM_MIN],
  [RIM_MIN, RIM_MAX, RIM_MAX],
  [RIM_MIN, RIM_MIN, RIM_MAX],
  [RIM_MAX, RIM_MIN, RIM_MAX],
];
const RAINBOW = `conic-gradient(${[...RIM, RIM[0]].map((c) => `rgb(${c.join(",")})`).join(", ")})`;

// hue: 0-360, clockwise from the top; strength: 0 (centre) to 1 (rim)
function colorAt(hue, strength) {
  const h = (((hue % 360) + 360) % 360) / 60;
  const i = Math.floor(h);
  const channels = RIM[i].map((a, k) => {
    const rim = a + (RIM[(i + 1) % 6][k] - a) * (h - i);
    return Math.round(255 + (rim - 255) * strength);
  });
  return `#${channels.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

function positionOf(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r, g, b);
  const chroma = max - Math.min(r, g, b);
  if (!chroma) return { hue: 0, strength: 0 };
  let h;
  if (max === r) h = (g - b) / chroma;
  else if (max === g) h = (b - r) / chroma + 2;
  else h = (r - g) / chroma + 4;
  return { hue: h * 60, strength: Math.min(1, chroma / (RIM_MAX - RIM_MIN)) };
}

// Accepts "#d2f0dc", "d2f0dc" or the short "#dfd"; returns null if incomplete.
function parseHex(text) {
  const digits = text.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{6}$/.test(digits)) return `#${digits}`;
  if (/^[0-9a-f]{3}$/.test(digits)) return `#${digits.replace(/./g, "$&$&")}`;
  return null;
}

const Trigger = styled.button`
  flex: none;
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size}px;
  padding: 0;
  border-radius: 50%;
  cursor: pointer;
  border: 1px solid rgba(0, 0, 0, 0.06);
  background: ${(p) =>
    p.$custom
      ? `radial-gradient(circle closest-side, ${p.$custom} 58%, #fff 62% 72%, transparent 76%), ${RAINBOW}`
      : RAINBOW};
  background-origin: border-box;
  box-shadow: ${(p) => (p.$custom ? p.$ring : "none")};
`;

const Panel = styled.div`
  position: fixed;
  z-index: 1000;
  padding: 14px;
  background: #ffffff;
  border: 1px solid #ecebe8;
  border-radius: 12px;
  box-shadow: 0 1px 2px rgba(20, 20, 20, 0.05), 0 16px 40px -16px rgba(20, 20, 20, 0.25);
`;

const Wheel = styled.div`
  position: relative;
  width: ${WHEEL}px;
  height: ${WHEEL}px;
  border-radius: 50%;
  background: radial-gradient(circle closest-side, #fff, rgba(255, 255, 255, 0)), ${RAINBOW};
  cursor: crosshair;
  touch-action: none;
  user-select: none;
`;

const Marker = styled.div`
  position: absolute;
  width: 18px;
  height: 18px;
  margin: -9px 0 0 -9px;
  border-radius: 50%;
  border: 2.5px solid #fff;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.25), 0 2px 6px rgba(0, 0, 0, 0.2);
  pointer-events: none;
`;

const HexRow = styled.label`
  display: flex;
  align-items: center;
  gap: 10px;
  width: ${WHEEL}px;
  margin-top: 12px;
  font-family: "Work Sans", system-ui, sans-serif;
  font-size: 12px;
  color: #8a8a8a;
`;

const HexInput = styled.input`
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 10px;
  border: 1px solid #e6e5e2;
  border-radius: 9px;
  background: #ffffff;
  font-family: inherit;
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
  color: #161616;
  outline: none;

  &:focus {
    border-color: #bdbdbd;
    box-shadow: 0 0 0 3px #f1f0ed;
  }
`;

// The colour's hex code: copy it from here, or type / paste one to use it.
function HexField({ value, onChange }) {
  const [draft, setDraft] = useState(null); // text being typed, null when idle
  return (
    <HexRow>
      Hex
      <HexInput
        value={draft ?? value}
        maxLength={9}
        spellCheck={false}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setDraft(e.target.value);
          const hex = parseHex(e.target.value);
          if (hex) onChange(hex);
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      />
    </HexRow>
  );
}

// A rainbow circle that sits after the preset swatches and opens a colour wheel.
// `ring` is the box-shadow the neighbouring swatches use when selected.
function ColorWheel({ value, onChange, size, ring }) {
  const [pos, setPos] = useState(null); // panel position, null when closed
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const open = pos !== null;
  const custom = COLORS.some((c) => c.value === value) ? null : value;

  function toggle() {
    if (open) return setPos(null);
    const r = triggerRef.current.getBoundingClientRect();
    const below = window.innerHeight - r.bottom > PANEL_HEIGHT + 12;
    setPos({
      left: clamp(r.left + r.width / 2 - PANEL_WIDTH / 2, 8, window.innerWidth - PANEL_WIDTH - 8),
      top: below ? r.bottom + 8 : Math.max(8, r.top - PANEL_HEIGHT - 8),
    });
  }

  useEffect(() => {
    if (!open) return;
    const close = () => setPos(null);
    function onDown(e) {
      if (!panelRef.current?.contains(e.target) && !triggerRef.current?.contains(e.target)) {
        close();
      }
    }
    function onKey(e) {
      if (e.key === "Escape") {
        // close just the wheel, not the whole block editor
        e.stopPropagation();
        close();
      }
    }
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  function pick(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const hue = (Math.atan2(dx, -dy) * 180) / Math.PI;
    onChange(colorAt(hue, Math.min(1, Math.hypot(dx, dy) / (WHEEL / 2))));
  }

  const { hue, strength } = positionOf(value);
  const angle = (hue * Math.PI) / 180;
  const reach = strength * (WHEEL / 2);

  return (
    <>
      <Trigger
        ref={triggerRef}
        type="button"
        title="Custom color"
        $size={size}
        $custom={custom}
        $ring={ring}
        onClick={toggle}
      />
      {open &&
        createPortal(
          // React passes portal events up to the note, which would start dragging it
          <Panel ref={panelRef} style={pos} onPointerDown={(e) => e.stopPropagation()}>
            <Wheel
              data-color-wheel
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                pick(e);
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e);
              }}
            >
              <Marker
                style={{
                  left: WHEEL / 2 + Math.sin(angle) * reach,
                  top: WHEEL / 2 - Math.cos(angle) * reach,
                  background: value,
                }}
              />
            </Wheel>
            <HexField value={value} onChange={onChange} />
          </Panel>,
          document.body
        )}
    </>
  );
}

export default ColorWheel;
