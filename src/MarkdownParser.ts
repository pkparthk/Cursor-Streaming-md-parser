const blogpostMarkdown = `# control

*humans should focus on bigger problems*

## Setup

\`\`\`bash
git clone git@github.com:anysphere/control
\`\`\`

\`\`\`bash
./init.sh
\`\`\`

## Folder structure

**The most important folders are:**

1. \`vscode\`: this is our fork of vscode, as a submodule.
2. \`milvus\`: this is where our Rust server code lives.
3. \`schema\`: this is our Protobuf definitions for communication between the client and the server.

Each of the above folders should contain fairly comprehensive README files; please read them. If something is missing, or not working, please add it to the README!

Some less important folders:

1. \`release\`: this is a collection of scripts and guides for releasing various things.
2. \`infra\`: infrastructure definitions for the on-prem deployment.
3. \`third_party\`: where we keep our vendored third party dependencies.

## Miscellaneous things that may or may not be useful

##### Where to find rust-proto definitions

They are in a file called \`aiserver.v1.rs\`. It might not be clear where that file is. Run \`rg --files --no-ignore bazel-out | rg aiserver.v1.rs\` to find the file.

## Releasing

Within \`vscode/\`:

- Bump the version
- Then:

\`\`\`
git checkout build-todesktop
git merge main
git push origin build-todesktop
\`\`\`

- Wait for 14 minutes for gulp and ~30 minutes for todesktop
- Go to todesktop.com, test the build locally and hit release
`;

let currentContainer: HTMLElement | null = null;

function runStream() {
  currentContainer = document.getElementById("markdownContainer")!;
  
  const tokens: string[] = [];
  let remainingMarkdown = blogpostMarkdown;
  while (remainingMarkdown.length > 0) {
    const tokenLength = Math.floor(Math.random() * 18) + 2;
    const token = remainingMarkdown.slice(0, tokenLength);
    tokens.push(token);
    remainingMarkdown = remainingMarkdown.slice(tokenLength);
  }

  const toCancel = setInterval(() => {
    const token = tokens.shift();
    if (token) {
      addToken(token);
    }
    else {
      clearInterval(toCancel);
    }
  }, 20);
}

// parser state
enum ParserState {
  NORMAL,
  INLINE_CODE,
  CODE_BLOCK,
  CODE_BLOCK_LANG, 
}

let state: ParserState = ParserState.NORMAL;
let backtickBuffer: string = ""; 
let currentElement: HTMLElement | null = null;
let codeBlockLanguage: string = "";
let isFirstLineOfCodeBlock: boolean = false;

function addToken(token: string) {
  if (!currentContainer) return;

  let i = 0;
  while (i < token.length) {
    const char = token[i];

    // handle backtick 
    if (char === "`") {
      backtickBuffer += "`";
      i++;
      continue;
    }

    // process backticks
    if (backtickBuffer.length > 0) {
      processBackticks();
    }

    // process current char
    if (state === ParserState.NORMAL) {
      processNormalChar(char);
    }
    else if (state === ParserState.INLINE_CODE) {
      processInlineCodeChar(char);
    }
    else if (state === ParserState.CODE_BLOCK) {
      processCodeBlockChar(char);
    }
    else if (state === ParserState.CODE_BLOCK_LANG) {
      processCodeBlockLangChar(char);
    }

    i++;
  }
}

function processBackticks() {
  const count = backtickBuffer.length;

  if (state === ParserState.NORMAL) { // outside code
    if (count >= 3) {
      
      startCodeBlock();      
      backtickBuffer = "`".repeat(count - 3);
      if (backtickBuffer.length > 0) {
        processBackticks();
      }
    }
    else if (count === 1) {
      
      startInlineCode();
      backtickBuffer = "";
    }
    else if (count === 2) {      
      startInlineCode();
      endInlineCode();
      backtickBuffer = "";
    }
  }
  else if (state === ParserState.INLINE_CODE) { // inside inline code
    if (count >= 1) {      
      endInlineCode();
      backtickBuffer = "`".repeat(count - 1);
      if (backtickBuffer.length > 0) {
        processBackticks();
      }
    }
  }
  else if (
    state === ParserState.CODE_BLOCK ||
    state === ParserState.CODE_BLOCK_LANG
  ) {
    if (count >= 3) {      
      endCodeBlock();
      backtickBuffer = "`".repeat(count - 3);
      if (backtickBuffer.length > 0) {
        processBackticks();
      }
    }
    else {      
      appendToCurrentElement(backtickBuffer);
      backtickBuffer = "";
    }
  }
}

function processNormalChar(char: string) {
  if (!currentElement) {
    currentElement = document.createElement("span");
    currentContainer!.appendChild(currentElement);
  }
  currentElement.textContent += char;
}

function processInlineCodeChar(char: string) { 
  if (currentElement) {
    currentElement.textContent += char;
  }
}

function processCodeBlockChar(char: string) {
  if (currentElement) {
    currentElement.textContent += char;
  }
}

function processCodeBlockLangChar(char: string) {
  if (char === "\n") {    
    state = ParserState.CODE_BLOCK;
    isFirstLineOfCodeBlock = false;
    if (currentElement) {
      currentElement.textContent += char;
    }
  }
  else {
    codeBlockLanguage += char;
    if (currentElement) {
      currentElement.textContent += char;
    }
  }
}

function startInlineCode() {
  state = ParserState.INLINE_CODE;
  currentElement = document.createElement("code");
  currentElement.style.backgroundColor = "#f4f4f4";
  currentElement.style.padding = "2px 4px";
  currentElement.style.borderRadius = "3px";
  currentElement.style.fontFamily = "monospace";
  currentElement.style.fontSize = "0.9em";
  currentContainer!.appendChild(currentElement);
}

function endInlineCode() {
  state = ParserState.NORMAL;
  currentElement = null;
}

function startCodeBlock() {
  state = ParserState.CODE_BLOCK_LANG;
  isFirstLineOfCodeBlock = true;
  codeBlockLanguage = "";

  const pre = document.createElement("pre");
  pre.style.backgroundColor = "#2d2d2d";
  pre.style.color = "#f8f8f8";
  pre.style.padding = "10px";
  pre.style.borderRadius = "5px";
  pre.style.overflow = "auto";
  pre.style.fontFamily = "monospace";
  pre.style.margin = "10px 0";

  const code = document.createElement("code");
  pre.appendChild(code);

  currentContainer!.appendChild(pre);
  currentElement = code;
}

function endCodeBlock() {
  state = ParserState.NORMAL;
  currentElement = null;
  codeBlockLanguage = "";
  isFirstLineOfCodeBlock = false;
}

function appendToCurrentElement(text: string) { // append text to curr ele
  if (currentElement) {
    currentElement.textContent += text;
  }
}
