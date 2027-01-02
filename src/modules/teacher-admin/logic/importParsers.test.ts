import { describe, expect, it } from 'vitest';
import { parseStudentsFromCsv } from './importParsers';

describe('parseStudentsFromCsv', () => {
  it('ignores gender column (男/女) and auto-generates unique seat-based usernames', () => {
    const csv = [
      '座號,姓名,性別',
      '1,陳睿東,男',
      '2,陳秉逸,男',
      '14,林小美,女',
    ].join('\n');
    const students = parseStudentsFromCsv(csv);
    expect(students).toHaveLength(3);
    expect(students.map((s) => s.username)).toEqual(['s01', 's02', 's14']);
    expect(students.map((s) => s.displayName)).toEqual(['陳睿東', '陳秉逸', '林小美']);
    expect(students.every((s) => s.password.length >= 6)).toBe(true);
  });

  it('detects gender column even when header row is omitted', () => {
    const csv = ['1,陳睿東,男', '6,黃振祐,男', '15,王小花,女'].join('\n');
    const students = parseStudentsFromCsv(csv);
    expect(students.map((s) => s.username)).toEqual(['s01', 's06', 's15']);
  });

  it('preserves explicit username and password columns when provided', () => {
    const csv = [
      '座號,學生姓名,登入帳號,登入密碼',
      '01,王小明,class605_01,abc123',
      '02,林小華,class605_02,xyz789',
    ].join('\n');
    const students = parseStudentsFromCsv(csv);
    expect(students[0]).toMatchObject({
      seatNo: '01',
      displayName: '王小明',
      username: 'class605_01',
      password: 'abc123',
    });
    expect(students[1]).toMatchObject({
      seatNo: '02',
      displayName: '林小華',
      username: 'class605_02',
      password: 'xyz789',
    });
  });
});
