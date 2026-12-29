// Copie de TEST a jocului cu bani infiniti: test-bani-infiniti.html (in .gitignore, nu se publica).
// Salveaza separat (cheia 'gravity-flip-save-TEST'), deci progresul real nu e atins.
// Rulare: node scripts/make-test-coins.mjs
import { readFileSync, writeFileSync } from 'node:fs';

let s = readFileSync('gravity-flip.html', 'utf8');
const sub = (oldText, newText, count = 1) => {
  const n = s.split(oldText).length - 1;
  if (n !== count) throw new Error(`gasit de ${n} ori (asteptat ${count}): ${oldText.slice(0, 60)}`);
  s = s.split(oldText).join(newText);
};

sub("'gravity-flip-save'", "'gravity-flip-save-TEST'", 2);
sub("v: 2, best: 0, wallet: 0,", "v: 2, best: 0, wallet: 999999,");
sub("    } catch (e) {}\n  }\n  async function persist() {\n    if (!hasStorage) return;",
    "    } catch (e) {}\n    save.wallet = 999999; // TEST: bani infiniti\n  }\n  async function persist() {\n    save.wallet = 999999; // TEST: banii se reumplu dupa fiecare cumparatura\n    if (!hasStorage) return;");
s = s.replace(/<title>[^<]*<\/title>/, '<title>Gravity Breach TEST (bani infiniti)</title>');

writeFileSync('test-bani-infiniti.html', s);
console.log('test-bani-infiniti.html gata');
