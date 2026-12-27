# Manikanta Project Gallery

Build a stylish, mobile-first portfolio website for "Manikanta Developers", a real estate builder in India working since the 1990s. It should feel like a premium personal portfolio, but for our projects.

USERS
1. Visitor (public, no login): browses projects and contacts us.
2. Developer/Admin (secure login): adds and manages projects.

PUBLIC SITE
- Hero: large building photo, company name, one-line tagline, "View Projects" button
- About: our story and services
- Projects: Netflix-style rows grouped as Apartments, Independent Houses, Commercial, with status (Ongoing / Completed)
- Project page: photo gallery, floor plan images (zoomable), description, location, room sizes in feet, 3D model viewer (.glb) or video if uploaded
- Contact: Call and WhatsApp buttons, hidden until a number is added in admin settings. No appointment booking.

ADMIN SIDE (/admin)
- Email and password login, no public sign-up
- Add, edit and delete projects (confirm before delete)
- Upload several photos and floor plans, choose a cover image
- Fields: name, location, category, status, description, room sizes
- Upload a 3D file or video made with an external AI tool
- Settings: company name, tagline, about text, contact number, logo
- Draft and Publish option

DESIGN
- Dark, elegant theme with one gold accent, large images, generous spacing
- Smooth, subtle hover and scroll animations
- English, Hindi and Telugu language switch
- Fast on slow mobile data: compress and lazy-load images

SECURITY
- Only the admin can write data, enforced on the server and database, not just hidden buttons
- Check file type and size on upload

RULES
- Never invent testimonials, awards, statistics or phone numbers. Use clearly marked placeholders.
- First show me the page plan, then build the public site, then the admin side.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f4076568-e1f5-518c-abaf-cfb8429b14c0).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
