/* ============================================================
   THE COSMIC QUESTION MACHINE · LOGIC          machine.js
   A shuffle-bag: every question in the chosen drawers comes out
   once before any repeats. The question of the day is the same
   for everyone on the same date. Nothing is saved.
   ============================================================ */
import { createRandom } from '../shared/seeded-random.js';
import { allQuestions } from './questions.js';

export function localDate(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/** The same question for everyone on a given day. */
export function questionOfTheDay(date = new Date(), list = allQuestions()) {
  const r = createRandom('cosmic-question:' + localDate(date));
  return list[Math.floor(r() * list.length)];
}

/** A bag of questions from the chosen drawers. draw() never repeats until the bag is empty. */
export function createBag(drawerIds, seed = Date.now(), list = allQuestions()) {
  const pool = list.filter(q => drawerIds.includes(q.drawer));
  const rand = createRandom(seed);
  let bag = [], last = null;
  return {
    size: pool.length,
    draw() {
      if (!pool.length) return null;
      if (!bag.length) {
        bag = rand.shuffle(pool);
        if (bag.length > 1 && bag[bag.length - 1] === last) bag.unshift(bag.pop());   // never the same twice in a row
      }
      last = bag.pop();
      return last;
    }
  };
}
