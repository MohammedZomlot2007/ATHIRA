// Each answer points to a family. Two consistent choices win. If all
// three differ, the explicitly chosen perfume note takes precedence.
export function matchScent(answers: number[]) {
  if (
    answers.length !== 3 ||
    answers.some((n) => !Number.isInteger(n) || n < 0 || n >= 5)
  )
    throw new RangeError("Three scent choices required");
  const [a, b, note] = answers;
  return a === b ? a : note;
}
export const questions = [
  {
    title: ["Where would you spend an hour?", "أين تفضّل أن تقضي ساعة؟"],
    options: [
      ["Sunlit dunes", "كثبان وقت الغروب"],
      ["Open sea", "البحر المفتوح"],
      ["A rose garden", "حديقة ورد"],
      ["Rainy woods", "غابة بعد المطر"],
      ["A moonlit terrace", "شرفة تحت القمر"],
    ],
    order: [0, 1, 2, 3, 4],
  },
  {
    title: ["What feels most like you?", "أيّ صفة تشبهك أكثر؟"],
    options: [
      ["Radiant", "دافئ"],
      ["Free-spirited", "حرّ"],
      ["Romantic", "رومانسي"],
      ["Grounded", "متّزن"],
      ["Mysterious", "غامض"],
    ],
    order: [3, 2, 4, 0, 1],
  },
  {
    title: ["Which note draws you in?", "أيّ رائحة تجذبك أكثر؟"],
    options: [
      ["Warm amber", "عنبر دافئ"],
      ["Sea salt", "ملح البحر"],
      ["Damask rose", "ورد دمشقي"],
      ["Fig leaf", "ورق التين"],
      ["Smoky oud", "عود مدخّن"],
    ],
    order: [1, 4, 3, 2, 0],
  },
];
