import { burst, tone } from '../sound';

/** La boîte pivote : un souffle, et du carton qui frotte. */
export const whoosh = (): void => {
  burst('bandpass', 260, 0.2, 0.42, 0, 1150);
  burst('highpass', 3600, 0.025, 0.3, 0.05);
};

/** Une face se cale contre l'écran. */
export const clunk = (): void => {
  tone(128, 0.22, 0.09, 0, 74, 'triangle');
  burst('lowpass', 620, 0.16, 0.05);
};
