# ForkCraft - Smart Pantry & Recipe Finder

Web application for searching recipes by pantry ingredients, filtering by cuisine and diet, checking nutrition macros, and submitting custom dishes.

## Tech Stack

- **Bundler:** Webpack 5 (`HtmlWebpackPlugin` + `EJS`, `MiniCssExtractPlugin`, `sass-loader`)
- **Styles:** SCSS 7-1 (`abstracts`, `vendors`, `themes`, `base`, `layout`, `components`, `pages`), BEM, mobile bottom tab navigation
- **JavaScript:** ES6 modules (`ApiGateway`, `StorageCache`, `RecipeRepository`, `PageStepper`, `RouteDispatcher`, `CatalogBoardView`, `DishDetailView`, `RecipeFormController`)
- **API:** `json-server` on port `3001` (`db.json`)

## Commands

```bash
npm install
npm start      # starts json-server (:3001) + webpack dev server (:8080)
npm run lint   # runs ESLint and Stylelint
npm run build  # outputs static build to ./docs
```
