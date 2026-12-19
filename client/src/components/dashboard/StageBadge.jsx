import Badge from './Badge';
import { STAGE_LABEL, STAGE_TONE } from '../../utils/format';
export default function StageBadge({ stage }) {
  return <Badge tone={STAGE_TONE[stage] || 'neutral'}>{STAGE_LABEL[stage] || stage}</Badge>;
}
