const fs = require('node:fs');
const path = require('node:path');
const ejs = require('ejs');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');

const PAGES = [
  { file: 'index.html', tpl: 'home.ejs', navKey: 'home' },
  { file: 'recipes.html', tpl: 'recipes.ejs', navKey: 'recipes' },
  { file: 'recipe.html', tpl: 'recipe.ejs', navKey: 'details' },
  { file: 'create.html', tpl: 'create.ejs', navKey: 'create' },
];

module.exports = (_env, argv) => {
  const isProd = argv.mode === 'production';
  const srcDir = path.resolve(__dirname, 'src');
  const dictionary = JSON.parse(
    fs.readFileSync(path.join(srcDir, 'i18n/en.json'), 'utf8'),
  );

  return {
    entry: path.join(srcDir, 'scripts/index.js'),
    output: {
      path: path.resolve(__dirname, 'docs'),
      filename: isProd ? 'js/bundle.[contenthash:8].js' : 'js/bundle.js',
      clean: true,
    },
    devtool: isProd ? false : 'source-map',
    devServer: {
      static: {
        directory: path.resolve(__dirname, 'public'),
      },
      port: 8080,
      hot: true,
      open: false,
    },
    module: {
      rules: [
        {
          test: /\.scss$/i,
          use: [
            isProd ? MiniCssExtractPlugin.loader : 'style-loader',
            {
              loader: 'css-loader',
              options: { url: false },
            },
            'sass-loader',
          ],
        },
      ],
    },
    plugins: [
      new MiniCssExtractPlugin({
        filename: isProd ? 'css/styles.[contenthash:8].css' : 'css/styles.css',
      }),
      new CopyWebpackPlugin({
        patterns: [
          {
            from: path.resolve(__dirname, 'public/media'),
            to: 'media',
          },
        ],
      }),
      ...PAGES.map(
        (p) =>
          new HtmlWebpackPlugin({
            filename: p.file,
            inject: 'body',
            minify: false,
            templateContent: () => {
              const rawTpl = fs.readFileSync(
                path.join(srcDir, 'templates', p.tpl),
                'utf8',
              );
              return ejs.render(
                rawTpl,
                { activeNav: p.navKey, t: dictionary },
                { views: [srcDir], filename: path.join(srcDir, 'templates', p.tpl) },
              );
            },
          }),
      ),
    ],
  };
};
