-- Cap existing per-user clap counts to the new maximum of 10
UPDATE "ArticleClap" SET "count" = 10 WHERE "count" > 10;
