// Shows how correct the estimates of the airport limits are. The skill "examine-airport" uses it.
//   node tools/grading-airports.ts
import { PERCENT } from '../src/constants.ts';
import { openRegister } from '../src/model/results.ts';
import { dateOf } from '../src/model/time.ts';
import {
  compareCapacities,
  errorOf,
  hubsWithEstimate,
  middleOf,
  standsFromPassengers,
  standUses,
} from './grading-capacities.ts';
import { readFiles } from './read-files.ts';
import { showProblems } from './show-problems.ts';

const { register, results } = openRegister(readFiles('.'), dateOf(new Date().toISOString()));
showProblems(register.label, results.problems);

const percent = (value: number | null) =>
  value === null ? 'not known' : `${Math.round(value * PERCENT)}%`;

const compared = compareCapacities(register, results.date);
for (const { id, published, estimate, basis, quotient } of compared)
  console.log(
    `${id}: estimate ${estimate} (${basis}), published ${Math.round(published)}, ${percent(quotient)}`,
  );
const quotients = compared.map(({ quotient }) => quotient);
console.log(
  `The middle estimate of ${compared.length} airports is ${percent(middleOf(quotients))}.`,
);
console.log(`The middle error is ${percent(middleOf(quotients.map(errorOf)))}.\n`);

const stands = standUses(register, results.date);
for (const { id, stands: number, movements } of stands)
  console.log(`${id}: ${number} stands, ${movements.toFixed(1)} movements for each stand`);
const middle = middleOf(stands.map(({ movements }) => movements));
console.log(`The middle use of ${stands.length} airports is ${middle?.toFixed(1)} movements.\n`);

for (const isLarge of [true, false]) {
  const numbers = standsFromPassengers(register, results.date, isLarge);
  console.log(
    `The middle estimate of ${numbers.length} ${isLarge ? 'large' : 'other'} airports with only passengers is ${middleOf(numbers)?.toFixed(1)} stands.`,
  );
}

const hubs = hubsWithEstimate(results);
console.log(`\nHubs with an estimate: ${hubs.length === 0 ? 'none' : hubs.join(', ')}`);
