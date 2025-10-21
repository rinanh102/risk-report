import * as fs from 'fs';

// read file Drop.Deck.Tailer.csv and make it to
// an array of strings
const file = fs.readFileSync('csv-result/Rail.Panel.Lifter.same.csv', 'utf8');
const fileLines = file.split('\n');

// read file risk_control_template.csv and make it to an array
const file2 = fs.readFileSync('csv/name2.csv', 'utf8');
const systemLines = file2.split('\n');


console.log('fileLines: ',fileLines)
// console.log('systeLines:',systemLines)

// compare the two arrays and find the difference
const difference = fileLines.filter(x => !systemLines.includes(x));
const same = fileLines.filter(x => systemLines.includes(x));

console.log(difference)
console.log('same: ', same.length)
console.log('diff: ',difference.length)
// write the difference to a new file
fs.writeFileSync('csv-result/Rail.Panel.Lifter1.difference.csv', difference.join('\n'));
// write the same to a new file
fs.writeFileSync('csv-result/Rail.Panel.Lifter1.same.csv', same.join('\n'));

