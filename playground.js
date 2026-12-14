// Experiments shown on Garden (playground.html), in order.
// To add one, copy a block between { } and change the values.
// Garden items are just looping videos in a masonry grid: no link, no zoom.
// "video" plays silently on loop; "cover" is the still shown before it loads.
// "kicker" is the small grey line above the title, e.g. "2026 / Wearable".
// "size" is the video's width and height, so the grid doesn't jump while loading.
// "wide": true makes an item two columns wide.
// "outline": true adds a thin grey border (handy for videos with a white background).
window.PLAYGROUND = [
  {
    "id": "symbol-clip",
    "kicker": "Wearable",
    "title": "Common Ground hair clip",
    "cover": "assets/garden/symbol-clip.jpg",
    "video": "assets/garden/symbol-clip.mp4",
    "size": [720, 1280]
  },
  {
    "id": "japan-album",
    "kicker": "2026 / Vibe coding",
    "title": "Japan trip photo album",
    "cover": "assets/garden/japan-album.jpg",
    "video": "assets/garden/japan-album.mp4",
    "size": [1068, 720],
    "wide": true,
    "outline": true
  },
  {
    "id": "watercolor-plants",
    "kicker": "2026 / Vibe coding",
    "title": "Watercolor plants you can water",
    "cover": "assets/garden/plants.jpg",
    "video": "assets/garden/plants.mp4",
    "size": [1068, 720],
    "wide": true,
    "outline": true
  }
];
