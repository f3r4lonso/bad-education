export default [
  {
    files: ["**/*.js", "**/*.mjs"],
    languageOptions: {
      globals: Object.fromEntries(
        "Story Questions Exam Figures document localStorage AudioContext setTimeout clearTimeout setInterval clearInterval URL innerWidth Sound process console"
          .split(" ")
          .map((k) => [k, "readonly"]),
      ),
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": "error",
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      "no-constant-condition": "error",
    },
  },
];
