52slow — version 4

1. Unzip this folder.
2. Open the unzipped 52slow-v4 folder in VS Code.
3. Open index.html, then use Live Preview to view the site.
4. When you are ready, upload the files inside the folder to the root of your 52slow GitHub repository (not the portfolio repository).

The HTML, CSS, JS, SVGs and projects.json all belong in the same folder.

To add a project, save its images inside images/ and update projects.json.
Example (replace the entire empty {} with your actual data):
{
  "1": {
    "title": "Your project title",
    "description": "A few lines about the project.",
    "madeWith": "Materials or tools",
    "image": "images/week-01.jpg",
    "details": ["images/week-01-detail-a.jpg", "images/week-01-detail-b.jpg"]
  }
}

The site uses the 2027 calendar with Monday-start weeks. The footer uses today's date and ISO week number.
The motion is a staggered transform animation with short curved paths. On narrower viewports the grid reflows. Timeline uses smaller tiles; the dimensions change immediately, not with a scaling animation.
The logo is an approximation in a wide, heavy system font, not the licensed Druk font.
