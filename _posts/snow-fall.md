---
title: snow-fall Web Component
date: 2023-12-15
githubProjectName: zachleat/snow-fall
titleHtml: '&lt;snow-fall&gt; Web Component'
tags:
  - project
  - web-components
seo:
  openGraphBackgroundImage: /og/sources/snow.jpg
  openGraphAlt: A snowy landscape with a variety of evergreen trees behind a small lake.
posterImage:
  showOnPage: true
  height: 14em
  name: Adam Chang
  source: https://unsplash.com/photos/snow-field-and-green-pine-trees-during-daytime-IWenq-4JHqo
---
`<snow-fall>` is a zero-dependency, JavaScript web component to add snow to your web site (or to an element on your web site). This is a web component implementation of [this Codepen](https://codepen.io/alphardex/pen/dyPorwJ) from [`alphardex`](https://codepen.io/alphardex).

* [Demo](https://zachleat.github.io/snow-fall/demo.html)
* [Source code on GitHub](https://github.com/zachleat/snow-fall)

<!-- <script type="module" src="/static/snow-fall.js"></script> -->
<is-land on:media="(prefers-reduced-motion: no-preference)">
	<snow-fall></snow-fall>
</is-land>

## Usage

```html
<script type="module" src="snow-fall.js"></script>

<!-- Add snow to the page -->
<snow-fall></snow-fall>

<!-- Add snow to the first child element -->
<snow-fall>
	<div style="width: 300px; height: 300px">
</snow-fall>
```

Installable from npm:

```
npm install @zachleat/snow-fall
```

### Use with `<is-land>`

This is best used with [`<is-land>`](https://www.zachleat.com/web/is-land/) to respect user preferences for reduced motion:

```html
<is-land on:media="(prefers-reduced-motion: no-preference)">
	<snow-fall></snow-fall>
</is-land>
```

### Change the snow color

```html
<!-- Change snow color -->
<snow-fall style="--snow-fall-color: rebeccapurple"></snow-fall>
```

### Change the number of snowflakes

```html
<!-- Default: 100 -->
<snow-fall count="200"></snow-fall>
```

### Change the size of the snowflakes

_Added in v1.0.2_

```html
<!-- Default: 10px -->
<snow-fall style="--snow-fall-size: 20px"></snow-fall>
```

### Force the rendering mode (page/element)

_You probably don’t need this._

```html
<snow-fall mode="page"></snow-fall>
<snow-fall mode="element"></snow-fall>
```