// The Christmas Quiz — edit the questions here.
// Each question: text, time (seconds), answers (2–4), mark the right one(s) with correct: true.
// double: true gives double points for that question.

module.exports = {
  title: 'The Great Christmas Quiz',
  questions: [
    {
      text: 'In "A Christmas Carol", what is Scrooge\'s first name?',
      time: 20,
      answers: [
        { text: 'Edgar' },
        { text: 'Ebenezer', correct: true },
        { text: 'Ernest' },
        { text: 'Elijah' },
      ],
    },
    {
      text: 'Which country started the tradition of decorating a Christmas tree?',
      time: 20,
      answers: [
        { text: 'England' },
        { text: 'Norway' },
        { text: 'Germany', correct: true },
        { text: 'USA' },
      ],
    },
    {
      text: 'Which of these is NOT one of Santa\'s reindeer?',
      time: 20,
      answers: [
        { text: 'Comet' },
        { text: 'Blitzen' },
        { text: 'Dasher' },
        { text: 'Blizzard', correct: true },
      ],
    },
    {
      text: 'Under which plant are people supposed to kiss at Christmas?',
      time: 15,
      answers: [
        { text: 'Mistletoe', correct: true },
        { text: 'Holly' },
        { text: 'Ivy' },
        { text: 'Poinsettia' },
      ],
    },
    {
      text: 'In "Home Alone", where is the family flying to when they leave Kevin behind?',
      time: 20,
      answers: [
        { text: 'London' },
        { text: 'Paris', correct: true },
        { text: 'Rome' },
        { text: 'New York' },
      ],
    },
    {
      text: '"Jingle Bells" was the first song ever played in space.',
      time: 15,
      answers: [
        { text: 'True', correct: true },
        { text: 'False' },
      ],
    },
    {
      text: 'What is the name of the Grinch\'s dog?',
      time: 15,
      answers: [
        { text: 'Buddy' },
        { text: 'Rex' },
        { text: 'Max', correct: true },
        { text: 'Spot' },
      ],
    },
    {
      text: 'Which country gives London a giant Christmas tree for Trafalgar Square every year?',
      time: 20,
      answers: [
        { text: 'Sweden' },
        { text: 'Denmark' },
        { text: 'Finland' },
        { text: 'Norway', correct: true },
      ],
    },
    {
      text: 'In the film "Elf", the four main elf food groups are candy, candy canes, candy corn and…?',
      time: 20,
      answers: [
        { text: 'Chocolate' },
        { text: 'Syrup', correct: true },
        { text: 'Cookies' },
        { text: 'Marshmallows' },
      ],
    },
    {
      text: 'What colour are mistletoe berries?',
      time: 15,
      answers: [
        { text: 'Red' },
        { text: 'White', correct: true },
        { text: 'Green' },
        { text: 'Purple' },
      ],
    },
    {
      text: 'What is the name of the snowman in "Frozen"?',
      time: 10,
      answers: [
        { text: 'Sven' },
        { text: 'Frosty' },
        { text: 'Olaf', correct: true },
        { text: 'Kristoff' },
      ],
    },
    {
      text: 'Saint Nicholas, who inspired Santa Claus, was born in what is now which country?',
      time: 20,
      answers: [
        { text: 'Turkey', correct: true },
        { text: 'Greece' },
        { text: 'Italy' },
        { text: 'Netherlands' },
      ],
    },
    {
      text: 'How many points does a snowflake usually have?',
      time: 15,
      answers: [
        { text: '4' },
        { text: '5' },
        { text: '6', correct: true },
        { text: '8' },
      ],
    },
    {
      text: 'Christmas Island is a real place in the Indian Ocean.',
      time: 15,
      answers: [
        { text: 'True', correct: true },
        { text: 'False' },
      ],
    },
    {
      text: 'How many gifts are given in total in "The Twelve Days of Christmas"?',
      time: 25,
      double: true,
      answers: [
        { text: '78' },
        { text: '144' },
        { text: '300' },
        { text: '364', correct: true },
      ],
    },
  ],
};
