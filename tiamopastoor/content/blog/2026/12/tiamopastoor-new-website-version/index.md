---
title: "TiamoPastoor.com website update!"
author: tiamopastoor
date: 2026-12-07
language: en
categories: ["Updates"]
---

Just a quick update to tell you that the website has been refreshed. You will barely notice anything on the outside, because most of the work was on the code and the backend. That's why I write this article to tell you about it :)

## The Issues Of An Old Website

My blog started 10+ years ago on a free tiny WordPress installation. I've migrated to new systems several times since then, and every time this was _a lot of work_ and _still left some things behind_.

After moving files, renaming folders, and writing code for days on end ... you just don't have the strength to do anything that is not "essential" to the migration.

This made the website a kind of Frankenstein of naming conventions, file formats, languages even (some things Dutch, some things English).

But now we have ... AI coding agents! I had a long list of notes, written down a year or two ago, with all the open issues from old migrations and tiny bugs or issues I saw with the website.

I gave it to the AI agent. It ran through all that "routine" work and cleaned up the whole thing in an hour or two. Now,

* Everything has consistent names and locations behind the scenes.
* All images are the same format and the same size (or "set of allowed sizes"), so the website should be smaller and faster to load.
* The website properly supports both Dutch and English, switching the interface automatically (but allowing you to override if it's wrong).
* Any missing links, missing images, "@TODO"s I'd left for myself but forgot to actually do long ago. All of them found and fixed.
* I added the same Search functionality I've added to other websites of mine in the past. Now you can actually search the entire blog properly and find what you want, which was pretty hard to do before.
* Smaller changes like optimizing accessibility, findability (search engines, marketing), etcetera.

To give a quick example: all images from before 2023 (WordPress era) were still in _one_ `uploads` folder. All jumbled-up, thrown together, in one massive folder. Because that's how WordPress does it, so the migration just copy-pasted all those assets into the same folder on the new website. Putting each image inside the folder _with the article it belongs to_ was way too painful a process to do back then. But AI can basically do a CTRL+F on the entire blog very quickly, match the image with the article, move it there, then do a check at the end that it's all correct.

Now that massive messy `uploads` folder is gone and the entire website is much more consistent (and less prone to missing images).

## AI? Noooooo!

This might sound like a dream come true, but it was an absolute NIGHTMARE to work with. 

All I wanted AI to do was fix the coding bugs and the maintenance/migration issues from long ago.

I explicitly told it, in several different ways, to NOT touch ANY of the content, styling, prose, etcetera. I hate AI writing. I know AI is a terrible web designer. I put clear red tape around it.

You guessed it: it decided to overhaul the entire website, remove half of my work, and replace it with garbage while I was out on a run :p

Pretty frustrating. I had to retry several times before it understood it wasn't allowed to touch any of that, and actually did the work. Luckily I use backups and versioning, so it wasn't hard to revert it.

But still. AI is great for these logical, large-scale, mechanical coding or restructuring tasks. But don't let it touch anything else because it _sucks_.

If I had to do this conversion and cleanup myself, even if I was smart and wrote scripts to automate most of it, it would take nearly a week. But AI did it in a few hours. (And that's including throwing away its old work and telling it to try again but DON'T ignore my instructions this time!)

## The Issues Of Too Many Domains

Long ago, I gave myself the rule that I could only have 5 domain names. (Those are your unique website addresses, like `tiamopastoor.com`, which cost 10-20 bucks each year to buy and maintain.) Especially after launching my store and even more projects, that number had risen to 10. That's too hard to maintain, costs too much money, and isn't as flexible as I think everything should be.

So, I folded the least important websites into the more important ones. My music website (`eltroubadour.com`) is now at `music.tiamopastoor.com` Exact some website, literally 2 minutes of work to point it there, but very clean if you ask me. 

{{% remark %}}
That domain registration will run out start of summer next year, so until then the old domain still works fine.
{{% /remark %}}

Same thing for my portfolio: `rodepanda.com` -> `portfolio.tiamopastoor.com`

Other websites that were clearly about games, or labelled as Pandaqi, were moved to subdomains of `pandaqi.com`. For example,

* `tutorials.pandaqi.com`
* `blog.pandaqi.com`
* `buddy.pandaqi.com` (my game buddy tools, to help when playing board games or video games, like score pads or timers)

The new structure is much cleaner, with just a few main projects that are completely self-contained. It's also cheaper, obviously, and the money I save has been partially used to run the code AI and get even more optimizations and tools going.

Honestly, sometimes I think I'm smart, sometimes I think I'm stupid. 

Domains aren't _that_ expensive and owning one has real value in this digital age. Other web developers sometimes have 100s of domains. So is it stupid to keep a personal limit of at most 5 websites? Am I overthinking this?

But then at the same time, my personal experience is what creates such "rules". The only reason I've built so much, and did it all with a terrible broken laptop, is _because_ I stay lean and minimal. Because I am flexible and efficient and don't allow things to explode in size and complexity.

Time will tell. For now I'm back at 5 websites, and much faster and cleaner ones at that.

## Conclusion

That was the update! 

There are way more fixes and improvements, of course. Such as dark/light/high-contrast theme. Such as book pages now available in English and Dutch. But I want to keep these articles short and focused on the most important parts.

I'll release an entire article series soon about my experiments and adventures with using AI for coding and finishing my open source/old projects.

Tiamo