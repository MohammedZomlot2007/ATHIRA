// React owns the selected chapter. The render loop reads fractional progress directly.
export type Playhead = {
  position: number;
  moving: boolean;
  mix?: (position: number) => void;
  invalidate?: () => void;
};
