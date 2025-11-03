
const mongoose = require('mongoose');
const { Schema } = mongoose;

const validTags = [
  'Array', 'String', 'LinkedList', 'Stack', 'Queue', 'Deque', 'Tree', 'Binary Search Tree',
  'Graph', 'Hashing', 'Heap', 'Priority Queue', 'Trie', 'DP',
  'Greedy', 'Binary Search', 'Two Pointer', 'Sliding Window', 'Matrix', 'Math',
  'Bit Manipulation', 'Sorting', 'Backtracking', 'Divide & Conquer', 'Others'
];

const problemSchema = new Schema({
  problemName: {
    type: String,
    required: [true, 'A problem name is required'],
    trim: true,
    unique: true,
  },

  questionTag: {
    type: [String],
    required: true,
    validate: {
      validator: (tags) => tags.every(tag => validTags.includes(tag)),
      message: 'Invalid tag found in questionTag. Allowed tags are: ' + validTags.join(', '),
    },
  },

  questionLink: {
    type: String,
    required: true,
    unique: true,
    match: [/^(http|https):\/\/[^ "]+$/, 'Please enter a valid URL'],
  },

  companyName: {
    type: [String],
    required: true,
    trim: true,
  },

  platformName: {
    type: String,
    required: true,
    enum: ['LeetCode', 'GeeksforGeeks', 'Codeforces', 'HackerRank', 'Other'],
  },

  solutions: {
    type: new Schema({
      python: { type: String, trim: true },
      cpp: { type: String, trim: true },
      java: { type: String, trim: true },
      javascript: { type: String, trim: true }
    }, { _id: false }),
    required: false
  },
}, { timestamps: true }); // timestamps adds createdAt & updatedAt automatically

const Problem = mongoose.model('Problem', problemSchema);

module.exports = Problem;
