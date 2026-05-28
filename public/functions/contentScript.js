window.triggerAiSearch = function() {
    console.log("event triggered");
    const selection = window.getSelection().toString();

    if (window.getSelection().rangeCount > 0) {
        let currentElement = window.getSelection().getRangeAt(0).endContainer.parentElement;
        console.log('hi');
        console.log(currentElement);
        while (currentElement && currentElement.parentElement) {
            if (currentElement.parentElement.tagName == 'DIV' || currentElement.parentElement.tagName == 'BODY') {
                console.log(currentElement.tagName);
                break;
            }
            else {
                currentElement = currentElement.parentElement;
                console.log(currentElement.tagName);
            }
        }

        const guid = uuidv4();
        const first8Chars = guid.substring(0, 8);
        console.log("Generated UUID:", first8Chars);

        var mainDiv = document.createElement("div");
        mainDiv.id = `MAINDIV${first8Chars}`;
        mainDiv.classList.add("gemini-div");
        mainDiv.classList.add("montserrat-400");
        console.log(`MAINDIV${first8Chars}`);

        var newDiv = document.createElement("div");
        newDiv.id = `ERASDIV${first8Chars}`;
        newDiv.classList = `gpt-container`;

        var geminiTitleContianer = document.createElement("div");

        geminiTitleContianer.classList.add("gemini-title-container");

        var geminiTitle = document.createElement("div");
        geminiTitle.classList.add("gemini-title-logoandtext");
        geminiTitle.classList.add("montserrat-400");
        var geminiCloseButton = document.createElement("button");
        geminiCloseButton.classList.add("hover-button");
        geminiCloseButton.innerText = "Close";
        geminiCloseButton.addEventListener('click', () => {
            var toRemove = document.getElementById(`MAINDIV${first8Chars}`);
            toRemove.remove();
        })

        console.log("here");

        var image = document.createElement("img");
        image.classList.add("gemini-title-logo")
        image.src = chrome.runtime.getURL("assets/logo.png");

        var tempDiv = document.createElement("div");
        tempDiv.innerText = "Gemini";

        geminiTitle.appendChild(image);
        geminiTitle.appendChild(tempDiv);

        geminiTitleContianer.appendChild(geminiTitle);
        geminiTitleContianer.appendChild(geminiCloseButton);

        console.log("here2");

        var newPara = document.createElement("div");
        newPara.classList = "gpt-extra-text montserrat-400"
        newPara.innerText = "Enter prompt for selected text ...";

        var gptInput = document.createElement("textarea");
        gptInput.id = `TXTAREA${first8Chars}`
        gptInput.className = `custom-textarea`;
        gptInput.placeholder = "Write your message here...";
        gptInput.style.minHeight = "4rem";

        var sendButton = document.createElement("button");
        sendButton.innerText = "Send";
        sendButton.classList.add("send-gemini-button");
        sendButton.addEventListener('click', () => {

            geminiAction(selection, first8Chars);

        })
        newDiv.appendChild(geminiTitleContianer);
        newDiv.appendChild(newPara);
        newDiv.appendChild(gptInput);
        newDiv.appendChild(sendButton);
        mainDiv.appendChild(newDiv);

        console.log("here3");
        console.log(mainDiv);
        console.log(currentElement);

        if (currentElement) {
            currentElement.parentElement.insertBefore(mainDiv, currentElement.nextSibling);
        }
        else {
            document.body.appendChild(mainDiv);
        }

    } else {
        console.log("no text selected");
    }
};

document.addEventListener("keydown", (event) => {
    console.log(`Key pressed: ${event.key}`);

    if (event.ctrlKey && event.key == 'x') {
        var settings = [];
        chrome.storage.local.get("SettingsToggle2b31b2d3", (result) => {
            settings = result.SettingsToggle2b31b2d3 || [];
            const isBrowserSearchEnabled = settings.find(s => s.name === "Browser Search")?.state ?? true;

            if (isBrowserSearchEnabled) {
                chrome.runtime.sendMessage({ action: "triggerGetSelection" }, () => {});
                chrome.runtime.sendMessage({ key: event.key }, () => {});
            }
        });
    }
});

function uuidv4() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

const geminiAction = async (selection, id) => {

    var textArea = document.getElementById(`TXTAREA${id}`);
    console.log(document.getElementsByTagName("textarea"));
    console.log(textArea);
    var questionAsked = textArea.value;
    var prompt = `phrase : ${selection}, user wants to know : ${questionAsked}`;

    console.log(prompt);

    chrome.runtime.sendMessage(
        { action: "ai:selectionAnswer", selection, question: questionAsked },
        (response) => {
        const answer = response?.ok
            ? response.data
            : (response?.error || "AI request failed. Check extension settings.");

        var geminiContent = document.createElement("div");
        geminiContent.classList.add('gemini-container-answer')
        var geminiContentQuestion = document.createElement("div");
        geminiContentQuestion.classList.add('gemini-question-part');
        var geminiContentSelectedText = document.createElement("div");
        var geminiContentAnswer = document.createElement("div");
        geminiContentAnswer.classList.add('gemini-answer-section')
        geminiContentAnswer.innerText = answer;
        geminiContentSelectedText.innerText = selection;
        geminiContentQuestion.appendChild(geminiContentSelectedText);
        if (questionAsked.length > 0) {
            var geminiContentUserQuestion = document.createElement("div");
            geminiContentUserQuestion.innerText = ` - ${questionAsked}`;
            geminiContentQuestion.appendChild(geminiContentUserQuestion);
        }
        geminiContent.appendChild(geminiContentQuestion);
        geminiContent.appendChild(geminiContentAnswer);

        var rootDiv = document.getElementById(`MAINDIV${id}`);
        console.log(`MAINDIV${id}`);

        console.log(rootDiv);
        console.log(document.getElementById(`ERASDIV${id}`));

        rootDiv.removeChild(document.getElementById(`ERASDIV${id}`));

        var newErasDiv = document.createElement("div");
        newErasDiv.id = `ERASDIV${id}`;
        newErasDiv.classList = `gpt-container`;

        var geminiTitleContianer = document.createElement("div");

        geminiTitleContianer.classList.add("gemini-title-container");

        var geminiTitle = document.createElement("div");
        geminiTitle.classList.add("gemini-title-logoandtext")
        var geminiCloseButton = document.createElement("button");
        geminiCloseButton.classList.add("hover-button");
        geminiCloseButton.classList.add("montserrat-400");
        geminiCloseButton.innerText = "Close";
        geminiCloseButton.addEventListener('click', () => {
            var toRemove = document.getElementById(`MAINDIV${id}`);
            toRemove.remove();
        })

        var image = document.createElement("img");
        image.classList.add("gemini-title-logo")
        image.src = chrome.runtime.getURL("assets/logo.png");

        var tempDiv = document.createElement("div");
        tempDiv.innerText = "Gemini";

        geminiTitle.appendChild(image);
        geminiTitle.appendChild(tempDiv);

        geminiTitleContianer.appendChild(geminiTitle);
        geminiTitleContianer.appendChild(geminiCloseButton);

        newErasDiv.appendChild(geminiTitleContianer);
        newErasDiv.appendChild(geminiContent);

        rootDiv.appendChild(newErasDiv);
    });
}

const fontUbuntu400URL = chrome.runtime.getURL('assets/Ubuntu400.ttf');
const fontMontserrat300URL = chrome.runtime.getURL('assets/Montserrat300.ttf');
const fontMontserrat400URL = chrome.runtime.getURL('assets/Montserrat400.ttf');

const style = document.createElement('style');
style.textContent = `
    @font-face {
        font-family: 'Ubuntu400';
        src: url('${fontUbuntu400URL}') format('truetype');
        font-weight: 400;
        font-style: normal;
    }

    @font-face {
        font-family: 'Montserrat300';
        src: url('${fontMontserrat300URL}') format('truetype');
        font-weight: 300;
        font-style: normal;
    }

    @font-face {
        font-family: 'Montserrat400';
        src: url('${fontMontserrat400URL}') format('truetype');
        font-weight: 400;
        font-style: normal;
    }

    .ubuntu-400 {
        font-family: "Ubuntu400", sans-serif;
        font-optical-sizing: auto;
        font-weight: 400;
        font-style: normal;
    }

    .montserrat-300 {
        font-family: "Montserrat300", sans-serif;
        font-optical-sizing: auto;
        font-weight: 300;
        font-style: normal;
    }

    .montserrat-400 {
        font-family: "Montserrat400", sans-serif;
        font-optical-sizing: auto;
        font-weight: 400;
        font-style: normal;
    }
`;

document.head.appendChild(style);


// Listen for messages from the background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "getSelection") {
        try {
            // Safely get the selected text from the webpage
            const selectedText = window.getSelection().toString();
            console.log("Selected Text:", selectedText);

            // Send the selected text back to the background script
            sendResponse({ selectedText });
        } catch (error) {
            console.error("Error retrieving selected text:", error);
            sendResponse({ selectedText: null, error: error.message });
        }
    }
});

// document.addEventListener("keydown", (event) => {
//     console.log(`Key pressed: ${event.key}`);
//     if (event.ctrlKey && event.key == 'x') {
//         // const selection = document.getSelection();
//         // console.log(selection);

//         chrome.runtime.sendMessage({ action: "triggerGetSelection" }, (response) => {
//             console.log("Response from background script:", response);
//         });

//         chrome.runtime.sendMessage({ key: event.key }, (response) => {
//             console.log("Response from background:", response);
//         });
//     }
// });

// // Listen for messages from the background script
// chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
//     if (message.action === "getSelection") {
//         // Get the selected text from the webpage
//         const selectedText = window.getSelection().toString();
//         console.log("Selected Text:", selectedText);

//         // Send the selected text back to the background script
//         sendResponse({ selectedText });
//     }
// });

// // document.addEventListener("keydown", (event) => {
// //     if (event.ctrlKey && event.key == 'y') { // Ctrl + y pressed
// //         // Send a message to the background script
// //         chrome.runtime.sendMessage({ action: "triggerGetSelection" }, (response) => {
// //             console.log("Response from background script:", response);
// //         });
// //     }
// // });