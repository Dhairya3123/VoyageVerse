const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");

const Listing = require("../models/listing.js");
const {isLoggedIn, isOwner, validateListing} = require("../middleware.js");

const { spawn } = require("child_process");

//python
async function getReviewSummary(commentsArray) {
    return new Promise((resolve, reject) => {
        const py = spawn('python', ['summarizer.py']);
        let summary = '';

        py.stdout.on('data', (data) => {
            summary += data.toString();
        });

        py.stderr.on('data', (data) => {
            console.error(`stderr: ${data}`);
        });

        py.on('close', () => resolve(summary.trim()));

        py.stdin.write(JSON.stringify({ comments: commentsArray }));
        py.stdin.end();
    });
}

//index route
router.get("/", wrapAsync(async (req,res) => {
    const allListings = await Listing.find({});
    res.render("listings/index", {allListings});
    
  }));
  
 //New route
 router.get("/new", isLoggedIn, (req,res) => {  
  res.render("listings/new.ejs");
});
  
  // show route
  // router.get("/:id", 
  //   wrapAsync(async (req, res) => {
  //   let {id} = req.params;
  //   const listing = await Listing.findById(id)
  //   .populate({
  //     path: "reviews",
  //     populate: {
  //       path: "author",
  //     },
  //   })
  //   .populate("owner");
  //   if(!listing){
  //     req.flash("error", "Listing you requested for does not exist!");
  //     res.redirect("/listings");
  //   }
  //   console.log(listing);
  //   res.render("listings/show.ejs", {listing});
  // }));

router.get("/:id", wrapAsync(async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id)
        .populate({
            path: "reviews",
            populate: { path: "author" }
        })
        .populate("owner");

    if (!listing) {
        req.flash("error", "Listing you requested for does not exist!");
        return res.redirect("/listings");
    }

    // Review comments for summarizer
    const reviewComments = listing.reviews.map(r => r.comment);
    const summary = await getReviewSummary(reviewComments);

    // Average rating
    let averageRating = 0;
    if (listing.reviews.length > 0) {
        const totalRating = listing.reviews.reduce((sum, review) => sum + review.rating, 0);
        averageRating = (totalRating / listing.reviews.length).toFixed(1);
    }

    res.render("listings/show.ejs", { listing, summary, averageRating });
}));

  // create route
  router.post(
    "/",
    isLoggedIn,
    validateListing,
    wrapAsync(async (req, res, next) => {     
      const newListing = new Listing(req.body.listing); // Use req.body.listing, not req.body
      newListing.owner = req.user._id;
      await newListing.save();
      req.flash("success","New Listing Created!");
      res.redirect("/listings");  
  })
  );
  
  //Edit route
  router.get("/:id/edit", isLoggedIn, isOwner, wrapAsync(async (req,res) => {
    let {id} = req.params;
    const listing = await Listing.findById(id);
    if(!listing){
      req.flash("error", "Listing you requested for does not exist!");
      res.redirect("/listings");
    }
    res.render("listings/edit.ejs",{ listing });
  }));
  
  //update route
  router.put("/:id", 
    isLoggedIn,
    isOwner,
    validateListing,
    wrapAsync(async ( req, res) => {  
    let {id} = req.params;    
    await Listing.findByIdAndUpdate(id, { ...req.body.listing});
    req.flash("success","Listing Updated!");
    res.redirect(`/listings/${id}`);
  }));
  
  //delete route
  router.delete("/:id", isLoggedIn, isOwner, wrapAsync(async (req, res) =>{
    let { id } = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id);
    console.log(deletedListing);
    req.flash("success","Listing Deleted!");
    res.redirect("/listings");
  }));

  module.exports = router;