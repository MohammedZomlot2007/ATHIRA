// React owns the selected chapter. The render loop reads fractional progress directly.
export type Playhead = {
  position: number;
  view: number;
  moving: boolean;
  visible?: boolean;
  mix?: (position: number) => void;
  invalidate?: () => void;
};
