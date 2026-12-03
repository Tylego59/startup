# CS 260 Notes

This file represents what I have learned about web programming.

- [My startup](https://startup.dategenerator.click)
- [My simon](https://simon.dategenerator.click)

## Helpful links

- [Course instruction](https://github.com/webprogramming260)
- [Canvas](https://byu.instructure.com)
- [MDN](https://developer.mozilla.org)

## AWS

Interesting things I have learned about AWS

- I have learned that it allows you to purchase and run a domain. It basically allows for the deployment of your website(s) to the world wide web.

## HTML

Interesting things I have learned about HTML

- In order to end a type, us a backslash and the type (ex. <td>table data</td>)
- use href= for a link, src= for an image, and alt= for the image name
- you can deploy html files to your domain, making it accessible through an extension of sorts. For example: simon.mydomain.click. The simon file does not simply replace the mydomain.click if we do not deploy it to do so.
- The subdomain must exist through route 53
- favicon is short for favorite icon, it is what allows for the little icon on the tab to appear. Use the code: \<link rel="icon" href="favicon.ico" />
- Make sure to save a file named "favicon.ico"
- By using \<form method="get" action="yourotherpage.html"> it can jump to the next page when you hit either login or create buttons.

## CSS

Interesting things I have learned about CSS

- It makes websites look WAY better
- By editing the body, sections, headers, etc in the \<styles> section, CSS can properly be used. You can edit text alignment, colors, and more.
- By using @import you can import fonts from places like [Google Fonts](https://fonts.google.com)
## React

Interesting things I have learned about React

- JavaScript can do really cool things, like making the websites interactive.
- We can use localStorage to save data across renderings and sessionStorage for small session details to help not clutter localStorage slowing down the program
- "useState" Declares a state variable that react preserves across re-renders.
- "useEffect" Handles operations that interact with things outside the component--such as fetching data from an API, setting up timers, manual DOM manipulation, or establishing WebSocket connections.
- "useNavigation" Calls on other pages written in other scripts.

## Startup Service (Node.js, Express & Authentication)

* **Express & Static Middleware:** Configured a Node.js web service in `service/index.js` listening on port `4000` and serving the production frontend assets using `express.static('public')`.
* **Authentication & Authorization:** Implemented registration (`POST /api/auth/create`), login (`POST /api/auth/login`), and logout (`DELETE /api/auth/logout`) endpoints using `bcryptjs` to hash passwords, `uuid` to generate session tokens, and `cookie-parser` with `httpOnly` and `sameSite: 'strict'` cookies.
* **Protected Routes (`verifyAuth`):** Created custom Express middleware that checks incoming `token` cookies before allowing access to user-specific endpoints (`/api/quiz/recommend`, `/api/ideas`, and `/api/reviews`).
* **Frontend & 3rd-Party API Integration:** Updated React components (`Login`, `Generator`, `Ideas`, `Friends`) to replace `localStorage` data storage with `fetch()` calls to backend endpoints and integrated a third-party quote API (`https://quote.cs260.click`) on the generator page.
* **Vite Proxy & PM2 Deployment:** Added a `/api` proxy in `vite.config.js` to route local development requests on port `5173` to Express on port `4000`, and deployed the full service to `dategenerator.click` managed by PM2.
