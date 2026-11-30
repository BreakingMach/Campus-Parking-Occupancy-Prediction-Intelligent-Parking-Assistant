import { PredictiveArcCanvas } from "@designcodeio/threeui";
import "@designcodeio/threeui/style.css";

export function Scene() {
  return (
    <div className="shader-frame" aria-hidden="true">
      <PredictiveArcCanvas
        brightness={1.00}
        hue={0}
        opacity={1.00}
        pointerAmount={1.00}
        saturation={1.00}
        smoothing={0.035}
        speed={1.00}
        variant="ribbon-field"
      />
    </div>
  );
}
