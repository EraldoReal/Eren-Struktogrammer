/**
 * English versions of the structograms used by English articles. They use the pseudocode style
 * the converter understands without any operator list (arrow assignment, Read/Print/Return,
 * `for i from a to b`, `while`, `until`), with English variable names.
 * Keys must match the German diagram keys; missing keys fall back to the German diagram.
 */
import type { StruktogrammDocument } from '../../../model/types';
import { anw, sg, solange, wenn, wiederhole, zaehle } from '../build';

export const ENGLISH_DIAGRAMS: Record<string, Record<string, StruktogrammDocument>> = {
  'was-ist-ein-struktogramm-din-66261': {
    eva: sg('evaEn', 'rectangleArea', [
      anw('Read width as Real'),
      anw('Read height as Real'),
      anw('area ← width * height'),
      anw('Print area'),
    ]),
    elemente: sg('elementeEn', 'overview', [
      anw('total ← 0'),
      zaehle('for i from 1 to 5', [anw('total ← total + i')]),
      wenn('total > 10', [anw('Print "big"')], [anw('Print "small"')]),
    ]),
  },
  'struktogramm-erstellen-anleitung': {
    notenschnitt: sg('notenschnittEn', 'gradeAverage', [
      anw('total ← 0.0'),
      anw('count ← 0'),
      anw('Read grade as Integer'),
      solange('while grade != 0', [
        anw('total ← total + grade'),
        anw('count ← count + 1'),
        anw('Read grade as Integer'),
      ]),
      wenn('count > 0', [anw('Print total / count')], [anw('Print "No grades entered"')]),
    ]),
  },
  'struktogramm-schleifen-erklaert': {
    zaehl: sg('zaehlEn', 'timesTable', [
      anw('Read number as Integer'),
      zaehle('for i from 1 to 10', [anw('Print i + " x " + number + " = " + i * number')]),
    ]),
    kopf: sg('kopfEn', 'doubling', [
      anw('amount ← 100.0'),
      anw('years ← 0'),
      solange('while amount < 200', [anw('amount ← amount * 1.05'), anw('years ← years + 1')]),
      anw('Print years'),
    ]),
    fuss: sg('fussEn', 'checkInput', [
      wiederhole('until number >= 1 AND number <= 6', [anw('Read number as Integer')]),
      anw('Print "Thanks, " + number'),
    ]),
  },
  'binaere-suche-struktogramm-erklaert': {
    binaer: sg('binaerEn', 'binarySearch(values as Array, target as Integer)', [
      anw('left ← 0'),
      anw('right ← length of values - 1'),
      solange('while left <= right', [
        anw('middle ← (left + right) DIV 2'),
        wenn('values[middle] == target', [anw('Return middle')], [
          wenn('values[middle] < target', [anw('left ← middle + 1')], [anw('right ← middle - 1')]),
        ]),
      ]),
      anw('Return -1'),
    ], 600),
  },
  'sortieralgorithmen-bubblesort-selectionsort-struktogramm': {
    bubble: sg('bubbleEn', 'bubbleSort(numbers as Array)', [
      anw('n ← length of numbers'),
      zaehle('for i from 0 to n - 2', [
        zaehle('for j from 0 to n - 2 - i', [
          wenn('numbers[j] > numbers[j + 1]', [
            anw('tmp ← numbers[j]'),
            anw('numbers[j] ← numbers[j + 1]'),
            anw('numbers[j + 1] ← tmp'),
          ]),
        ]),
      ]),
      anw('Return numbers'),
    ], 560),
  },
  'tracertabelle-schreibtischtest-struktogramm': {
    quersumme: sg('quersummeEn', 'digitSum(number as Integer)', [
      anw('total ← 0'),
      solange('while number > 0', [anw('total ← total + number MOD 10'), anw('number ← number DIV 10')]),
      anw('Return total'),
    ]),
  },
  'struktogramm-in-java-uebersetzen': {
    java: sg('javaEn', 'countEven(values as Array of Integers)', [
      anw('count ← 0'),
      anw('n ← length of values'),
      zaehle('for i from 0 to n - 1', [wenn('values[i] mod 2 = 0', [anw('count ← count + 1')])]),
      anw('Return count'),
    ]),
  },
  'struktogramm-in-csharp-uebersetzen': {
    csharp: sg('csharpEn', 'countEven(values as Array of Integers)', [
      anw('count ← 0'),
      anw('n ← length of values'),
      zaehle('for i from 0 to n - 1', [wenn('values[i] mod 2 = 0', [anw('count ← count + 1')])]),
      anw('Return count'),
    ]),
  },
  'struktogramm-in-python-java-umwandeln': {
    zins: sg('zinsEn', 'savingsPlan', [
      anw('Read rate as Real'),
      anw('Read years as Integer'),
      anw('balance ← 0.0'),
      zaehle('for y from 1 to years', [
        anw('balance ← (balance + rate * 12) * 1.03'),
        anw('Print "Year " + y + ": " + round(balance, 2)'),
      ]),
    ]),
  },
};
