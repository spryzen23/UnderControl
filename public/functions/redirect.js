console.log("YouTube Shorts Redirect Extension Loaded! 🚀");

if (window.location.href.includes("youtube.com/shorts/")) {
    console.log("Redirecting from Shorts...");  // Debugging log
    window.location.replace("https://www.youtube.com/");
}
