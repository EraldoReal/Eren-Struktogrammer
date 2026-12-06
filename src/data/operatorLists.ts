/**
 * Ready-made lists of own operators, one per pseudocode dialect that schools use. A list belongs to a
 * language; the user switches lists on and off (onboarding, operators panel). Add a dialect by adding
 * an entry here: nothing else has to change.
 */
import type { CustomOperatorEntry, OperatorRole } from '../model/types.ts';

export interface OperatorListDef {
  id: string;
  language: 'en';
  name: string;
  /** one line with typical statements */
  summary: string;
  /** shown in the operators panel and the onboarding */
  description: string;
  operators: readonly Omit<CustomOperatorEntry, 'id' | 'listId'>[];
}

const op = (title: string, syntax: string, role: OperatorRole, description: string) => ({ title, syntax, role, description });

export const OPERATOR_LISTS: readonly OperatorListDef[] = [
  {
    id: 'plain-en',
    language: 'en',
    name: 'Plain English',
    summary: 'Declare x as Integer · Set x to 5 · Print x',
    description: 'Short English commands that read like a sentence. A good start for everyone.',
    operators: [
      op('Declare', 'Declare {name} as {type}', 'declaration', 'Create a new variable.'),
      op('Declare (no type)', 'Declare {name}', 'declaration', 'Create a new variable without a type.'),
      op('Declare and set', 'Declare {name} as {type} = {value}', 'declinit', 'Create a variable with a start value.'),
      op('Set', 'Set {name} to {value}', 'assignment', 'Change an existing variable.'),
      op('Read', 'Read {name} as {type}', 'input', 'Read a value from the user into a new variable.'),
      op('Read (no type)', 'Read {name}', 'input', 'Read a value from the user.'),
      op('Print', 'Print {value}', 'output', 'Output a value.'),
      op('Print line', 'Print line {value}', 'outputln', 'Output a value followed by a line break.'),
      op('Return', 'Return {value}', 'return', 'Give a result back.'),
      op('Call', 'Call {function}({arguments})', 'call', 'Call another structogram.'),
    ],
  },
  {
    id: 'cambridge',
    language: 'en',
    name: 'Cambridge IGCSE & A Level',
    summary: 'DECLARE x : INTEGER · x ← 5 · OUTPUT x',
    description: 'The pseudocode of the Cambridge International exams (capital keywords, arrow assignment).',
    operators: [
      op('DECLARE', 'DECLARE {name} : {type}', 'declaration', 'DECLARE Counter : INTEGER'),
      op('CONSTANT (arrow)', 'CONSTANT {name} ← {value}', 'init', 'CONSTANT Pi ← 3.14'),
      op('CONSTANT (<-)', 'CONSTANT {name} <- {value}', 'init', 'CONSTANT Pi <- 3.14'),
      op('Assignment (arrow)', '{name} ← {value}', 'init', 'Counter ← Counter + 1'),
      op('Assignment (<-)', '{name} <- {value}', 'init', 'Counter <- Counter + 1'),
      op('INPUT', 'INPUT {name}', 'input', 'INPUT Name'),
      op('OUTPUT', 'OUTPUT {value}', 'output', 'OUTPUT "Hello"'),
      op('RETURN', 'RETURN {value}', 'return', 'RETURN Total'),
      op('CALL', 'CALL {function}({arguments})', 'call', 'CALL Greet(Name)'),
      op('CALL (no arguments)', 'CALL {function}', 'call', 'CALL Reset'),
    ],
  },
  {
    id: 'aqa',
    language: 'en',
    name: 'AQA GCSE',
    summary: 'x ← 5 · OUTPUT x · x ← USERINPUT',
    description: 'The pseudocode of the AQA GCSE Computer Science exam.',
    operators: [
      op('Read input', '{name} ← USERINPUT', 'input', 'name ← USERINPUT'),
      op('Read input (<-)', '{name} <- USERINPUT', 'input', 'name <- USERINPUT'),
      op('CONSTANT', 'CONSTANT {name} ← {value}', 'init', 'CONSTANT limit ← 10'),
      op('Assignment (arrow)', '{name} ← {value}', 'init', 'total ← total + 1'),
      op('Assignment (<-)', '{name} <- {value}', 'init', 'total <- total + 1'),
      op('OUTPUT', 'OUTPUT {value}', 'output', 'OUTPUT total'),
      op('RETURN', 'RETURN {value}', 'return', 'RETURN total'),
      op('Subroutine call', '{function}({arguments})', 'call', 'greet(name)'),
    ],
  },
  {
    id: 'python-style',
    language: 'en',
    name: 'Python-style (OCR, Edexcel)',
    summary: 'x = 5 · print(x) · x = input()',
    description: 'The OCR reference language and Edexcel pseudocode, which look like Python.',
    operators: [
      op('Input', '{name} = input()', 'input', 'name = input()'),
      op('Input with prompt', '{name} = input({value})', 'input', 'name = input("Name? ")'),
      op('Assignment', '{name} = {value}', 'init', 'total = total + 1'),
      op('print', 'print({value})', 'output', 'print(total)'),
      op('return', 'return {value}', 'return', 'return total'),
      op('Procedure call', '{function}({arguments})', 'call', 'greet(name)'),
    ],
  },
  {
    id: 'ap-csp',
    language: 'en',
    name: 'AP Computer Science Principles',
    summary: 'x ← 5 · DISPLAY(x) · x ← INPUT()',
    description: 'The exam reference sheet pseudocode of the College Board.',
    operators: [
      op('INPUT', '{name} ← INPUT()', 'input', 'x ← INPUT()'),
      op('Assignment', '{name} ← {value}', 'init', 'x ← x + 1'),
      op('DISPLAY', 'DISPLAY({value})', 'output', 'DISPLAY(x)'),
      op('DISPLAYNL', 'DISPLAYNL({value})', 'outputln', 'DISPLAYNL(x)'),
      op('RETURN', 'RETURN({value})', 'return', 'RETURN(x)'),
      op('Procedure call', '{function}({arguments})', 'call', 'greet(name)'),
    ],
  },
  {
    id: 'ib',
    language: 'en',
    name: 'IB Computer Science',
    summary: 'x = 5 · output x · input x',
    description: 'The pseudocode of the International Baccalaureate (lower-case keywords).',
    operators: [
      op('input', 'input {name}', 'input', 'input name'),
      op('output', 'output {value}', 'output', 'output total'),
      op('Assignment', '{name} = {value}', 'init', 'total = total + 1'),
      op('return', 'return {value}', 'return', 'return total'),
    ],
  },
];

export const DEFAULT_LIST_ID = 'plain-en';
