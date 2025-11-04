//Q1 — Largest Rectangle of 1s in a Binary Matrix
const maximalRectangle = (matrix) => {
  if (!matrix.length) return 0;
  const [rows, cols] = [matrix.length, matrix[0].length];
  const heights = Array(cols).fill(0);
  let maxArea = 0;

  const rect = (h) => {
    const stack = [], heightsPlusZero = [...h, 0];
    return heightsPlusZero.reduce((max, cur, i) => {
      while (stack.length && cur < heightsPlusZero[stack.at(-1)]) {
        const height = heightsPlusZero[stack.pop()];
        const width = stack.length ? i - stack.at(-1) - 1 : i;
        max = Math.max(max, height * width);
      }
      stack.push(i);
      return max;
    }, 0);
  };

  for (const row of matrix) {
    for (let c = 0; c < cols; c++) heights[c] = row[c] ? heights[c] + 1 : 0;
    maxArea = Math.max(maxArea, rect(heights));
  }

  return maxArea;
};



const matrix = [
  [1, 1, 1, 0, 0]
];

console.log(maximalRectangle(matrix)); // 3

//Q2 — Debounce (implementing from scratch)
function debounce(func, wait = 250, { leading = false } = {}) {
  let timer = null;
  let lastArgs, lastThis;

  const invoke = () => {
    func.apply(lastThis, lastArgs);
    lastArgs = lastThis = null;
  };

  const debounced = function (...args) {
    lastArgs = args;
    lastThis = this;

    const callNow = leading && !timer;

    clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      if (!leading) invoke();
    }, wait);

    if (callNow) invoke();
  };

  debounced.cancel = () => {
    clearTimeout(timer);
    timer = lastArgs = lastThis = null;
  };

  return debounced;
}
function onResize() {
  console.log("Resized at", new Date().toLocaleTimeString());
}

window.addEventListener("resize", debounce(onResize, 1000));

//Q3 — Flood Fill (DFS/BFS)
function floodFill(image, sr, sc, newColor) {
  const orig = image[sr][sc];
  if (orig === newColor) return image;
  const [m,n]=[image.length, image[0].length]
  const stack = [[sr, sc]];

  while (stack.length) {
    const [r, c] = stack.pop();
    if (r < 0 || r >= m || c < 0 || c >= n) continue;
    if (image[r][c] !== orig) continue;
    image[r][c] = newColor;
    stack.push([r+1,c],[r-1,c],[r,c+1],[r,c-1]);
  }

  return image;
}
const image = [
  [1,1,1],
  [1,1,0],
  [1,0,1]
];

console.log(floodFill(image, 1, 1, 2)); 
/*[
  [2,2,2],
  [2,2,0],
  [2,0,1]
]
*/

//Q4 — Two-Sum in a Sorted Array (two-pointer explanation)
function twoSumSorted(arr, target) {
  const sorted = [...arr].sort((a,b) => a-b);
  const res=[];
  let left = 0;
  let right = sorted.length - 1;

  while (left < right) {
    const sum = sorted[left] + sorted[right];

    if (sum === target) res.push([left, right]);

    if (sum < target) left++;
    else right--;
  }

  return res;
}
function twoSumSortedBetter(arr, target) {
  // store value + original index
  const sorted = arr.map((value, index) => ({ value, index }))
                    .sort((a, b) => a.value - b.value);

  const res = [];
  let left = 0;
  let right = sorted.length - 1;

  while (left < right) {
    const sum = sorted[left].value + sorted[right].value;

    if (sum === target) {
      res.push([sorted[left].index, sorted[right].index]);
      // move both pointers to avoid duplicates
      left++;
      right--;
    } else if (sum < target) {
      left++;
    } else {
      right--;
    }
  }

  return res;
}

const nums = [2,8,9,0, 3, 4, 7,5,-8, 11, 15]; // <-- must be sorted
const target = -6;

const result = twoSumSorted(nums, target);
const result2= twoSumSortedBetter(nums, target);
console.log(result, result2);

//Q5 — Minimum Edge Reversals to Reach All Nodes from 0 (graph transform)
function minEdgeReversals(n, edges) {
    // Build weighted graph: original edge cost 0, reversed edge cost 1
    const graph = Array.from({ length: n }, () => []);
    for (const [u, v] of edges) {
        graph[u].push([v, 0]); // original edge
        graph[v].push([u, 1]); // reverse edge
    }

    // 0-1 BFS
    const cost = Array(n).fill(Infinity);
    cost[0] = 0;
    const deque = [];
    deque.push(0);

    while (deque.length > 0) {
        const node = deque.shift();

        for (const [nei, w] of graph[node]) {
            if (cost[node] + w < cost[nei]) {
                cost[nei] = cost[node] + w;
                if (w === 0) {
                    deque.unshift(nei); // push front for 0-cost
                } else {
                    deque.push(nei); // push back for 1-cost
                }
            }
        }
    }

    return cost;
}

// Example usage
// const edges1 = [[0,1], [2,0], [3,2]];
// const n1 = 4;
// const edges2 = [[0,1], [1,2], [0,3],[4,3]];
// const n2 = 5;
// const edges3 = [[0,2], [3,2], [1,0]];
// const n3 = 4;
// const edges4 = [[0,3], [2,1], [4,0]];
// const n4 = 5;
const edges = [[0,1],[4,1],[4,3],[3,1],[2,4]];
const n = 5;

console.log(minEdgeReversals(n, edges));
// Output: [ 0, 0, 2, 1, 1 ]


//Q8 — Kth Largest Element (Quickselect)
function findKthLargest(nums, k) {
  const target = k - 1;       // kth largest → index in descending order
  let left = 0;
  let right = nums.length - 1;

  while (left <= right) {
    // pick middle element as pivot
    const pivot = nums[Math.floor((left + right) / 2)];

    // 3-way partition
    let i = left, l = left, r = right;
    while (i <= r) {
      if (nums[i] > pivot) {
        [nums[i], nums[l]] = [nums[l], nums[i]];
        i++; l++;
      } else if (nums[i] < pivot) {
        [nums[i], nums[r]] = [nums[r], nums[i]];
        r--;
      } else {
        i++;
      }
    }

    // decide which side to continue
    if (target < l) right = l - 1;
    else if (target > r) left = r + 1;
    else return nums[target];
  }
}
console.log(findKthLargest([7,10,4,3,20,15], 3)); // 10

//Q9 — Validate Parentheses with Stars

//Pseudo-code: Maintain range [low, high] for possible open count:
function checkValidString(s) {
  let minOpen = 0;  // minimum possible '('
  let maxOpen = 0;  // maximum possible '('

  for (const char of s) {
    switch (char) {
      case '(': 
        minOpen++;
        maxOpen++;
        break;
      case ')':
        minOpen = Math.max(minOpen - 1, 0);
        maxOpen--;
        break;
      case '*': 
        // '*' can be '(', ')' or empty
        minOpen = Math.max(minOpen - 1, 0);
        maxOpen++;
        break;
    }

    // too many closing ')'
    if (maxOpen < 0) return false;
  }

  // if minOpen is 0 → all '(' can be matched
  return minOpen === 0;
}
//Example usage:
console.log(checkValidString("()"));          // true
console.log(checkValidString("(*)"));         // true
console.log(checkValidString("(*))"));        // true
console.log(checkValidString("(*()*)"));      // true
console.log(checkValidString("(((*)"));       // false
console.log(checkValidString("(((*)"));    //false

//Q10 — Async Pool / Concurrency
async function asyncPool(tasks, limit) {
  const results = new Array(tasks.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < tasks.length) {
      const current = nextIndex++;
      try {
        results[current] = await tasks[current]();
      } catch (err) {
        results[current] = err;
      }
    }
  }

  // Launch `limit` workers
  const workers = [];
  for (let i = 0; i < Math.min(limit, tasks.length); i++) {
    workers.push(worker());
  }

  await Promise.all(workers);
  return results;
}
const tasks = [1,2,3,4,5].map(n => async () => {
  await new Promise(r => setTimeout(r, 1000 * Math.random()));
  console.log(`Task ${n} done`);
  return n * 2;
});

asyncPool(tasks, 2).then(res => console.log('Results:', res));



