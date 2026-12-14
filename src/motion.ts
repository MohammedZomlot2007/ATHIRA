// React owns the selected chapter. The render loop reads fractional progress directly.
export type Playhead = {
  position: number;
  view: number;
  moving: boolean;
  visible?: boolean;
  sound?: (t: number) => void;
  dx?: number;
  dy?: number;
  custom?: boolean;
  preview?: (position?: number) => boolean;
  mix?: (position: number) => void;
  invalidate?: () => void;
};
