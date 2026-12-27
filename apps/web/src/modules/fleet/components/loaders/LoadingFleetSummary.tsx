import { FLEET_SUMMARY_GRID_CLASSES, STAT_SKELETON_KEYS } from '../../constants/fleet-summary';
import { LoadingFleetStat } from './LoadingFleetStat';

export const LoadingFleetSummary = () => (
  <div role="status" aria-busy="true" aria-label="Loading fleet summary" className={FLEET_SUMMARY_GRID_CLASSES}>
    {STAT_SKELETON_KEYS.map((key) => (
      <LoadingFleetStat key={key} />
    ))}
  </div>
);
