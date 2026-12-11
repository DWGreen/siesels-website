export type SpecialOffer = {
  name: string;
  price: string;
  details: string;
};

export type SpecialTextAlternative = {
  heading: string;
  effectiveDates: string;
  introduction?: string;
  offers: SpecialOffer[];
  notices?: string[];
};

// Crop bounds are percentages of the original flyer, measured from its top-left.
export type SpecialRegion = {
  label: string;
  src?: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type SpecialImage = {
  id: string;
  src: string;
  detailSrc?: string;
  alt: string;
  title?: string;
  textAlternative: SpecialTextAlternative;
  guidedRegions?: SpecialRegion[];
};

export type SpecialsCategory = {
  id: string;
  title: string;
  images: SpecialImage[];
};

export const biWeeklySpecials: SpecialImage[] = [
  {
    "id": "special-1",
    "src": "/images/specials/biweekly/12-04-26/page1.webp",
    "detailSrc": "/images/specials/biweekly/12-04-26/page1-hd.webp",
    "title": "Holiday Roasts, Hams & More",
    "alt": "Holiday specials, page 1 of 2, December 4–31, 2026. Standing rib roasts, hams, smoked turkey, pork crown roast, top round roast, and horseradish.",
    "guidedRegions": [
      {
        "label": "USDA Choice and USDA Prime Standing Rib Roasts",
        "x": 4.29,
        "y": 30.61,
        "width": 73.71,
        "height": 26.64,
        "src": "/images/specials/biweekly/12-04-26/page1-item-1.webp"
      },
      {
        "label": "Fred’s Horseradish",
        "x": 78,
        "y": 30.61,
        "width": 17.71,
        "height": 27.15,
        "src": "/images/specials/biweekly/12-04-26/page1-item-2.webp"
      },
      {
        "label": "Kruse Bone-In Ham",
        "x": 4.29,
        "y": 61.22,
        "width": 51.05,
        "height": 19.57,
        "src": "/images/specials/biweekly/12-04-26/page1-item-3.webp"
      },
      {
        "label": "Siesel’s In-House Double Smoked Hams",
        "x": 52.1,
        "y": 60.93,
        "width": 43.71,
        "height": 19.87,
        "src": "/images/specials/biweekly/12-04-26/page1-item-4.webp"
      },
      {
        "label": "Siesel’s In-House Smoked Turkeys",
        "x": 4.29,
        "y": 81.02,
        "width": 29.71,
        "height": 15.89,
        "src": "/images/specials/biweekly/12-04-26/page1-item-5.webp"
      },
      {
        "label": "Pork Crown Roast",
        "x": 35.24,
        "y": 81.02,
        "width": 30.95,
        "height": 15.89,
        "src": "/images/specials/biweekly/12-04-26/page1-item-6.webp"
      },
      {
        "label": "Top Round Roast",
        "x": 66.57,
        "y": 81.02,
        "width": 29.24,
        "height": 15.89,
        "src": "/images/specials/biweekly/12-04-26/page1-item-7.webp"
      }
    ],
    "textAlternative": {
      "heading": "Happy Holidays! Set the Table!",
      "effectiveDates": "Prices effective Friday, December 4 through Thursday, December 31, 2026.",
      "offers": [
        {
          "name": "USDA Choice Standing Rib Roast",
          "price": "$30.99 per lb.",
          "details": "100% Midwestern beef, selected for marbling and quality."
        },
        {
          "name": "USDA Prime Standing Rib Roast",
          "price": "$34.99 per lb.",
          "details": "100% Midwestern beef, selected for marbling and quality."
        },
        {
          "name": "Fred’s Horseradish",
          "price": "$11.99 each",
          "details": "11 oz. Freshly grated. While supplies last."
        },
        {
          "name": "Kruse Bone-In Ham",
          "price": "$4.49 per lb.",
          "details": "Premium bone-in ham available whole or half."
        },
        {
          "name": "Siesel’s In-House Double Smoked Hams",
          "price": "$5.49 per lb.",
          "details": "Premium Kruse bone-in ham, hand-scored and double smoked in-house. An Iowa Meat Farms and Siesel’s Meats signature exclusive."
        },
        {
          "name": "Siesel’s In-House Smoked Turkeys",
          "price": "$8.99 per lb.",
          "details": "Signature turkeys expertly smoked in-house."
        },
        {
          "name": "Pork Crown Roast",
          "price": "$15.99 per lb.",
          "details": "14–16 bones create a full roast. Average weight 10–14 lbs."
        },
        {
          "name": "Top Round Roast",
          "price": "$8.99 per lb.",
          "details": "USDA Choice, 100% Midwestern beef. A lean cut for homemade roast beef."
        }
      ],
      "notices": []
    }
  },
  {
    "id": "special-2",
    "src": "/images/specials/biweekly/12-04-26/page2.webp",
    "detailSrc": "/images/specials/biweekly/12-04-26/page2-hd.webp",
    "title": "Butcher Shop, Seafood & Holiday Entertaining",
    "alt": "Holiday specials, page 2 of 2. Beef, pork, turkey, lamb, seafood, deli party trays, handmade dips, and Julian pies.",
    "guidedRegions": [
      {
        "label": "USDA Prime Top Sirloin Roast",
        "x": 4.19,
        "y": 3.24,
        "width": 39.05,
        "height": 13.76,
        "src": "/images/specials/biweekly/12-04-26/page2-item-1.webp"
      },
      {
        "label": "Maine Lobster Tails",
        "x": 43.24,
        "y": 3.24,
        "width": 26.29,
        "height": 16.92,
        "src": "/images/specials/biweekly/12-04-26/page2-item-2.webp"
      },
      {
        "label": "Fresh Scottish Salmon",
        "x": 69.62,
        "y": 3.24,
        "width": 26.19,
        "height": 16.92,
        "src": "/images/specials/biweekly/12-04-26/page2-item-3.webp"
      },
      {
        "label": "USDA Choice Flat Cut Brisket",
        "x": 4.19,
        "y": 17.14,
        "width": 39.05,
        "height": 13.91,
        "src": "/images/specials/biweekly/12-04-26/page2-item-4.webp"
      },
      {
        "label": "Deli Party Trays",
        "x": 43.33,
        "y": 20.75,
        "width": 52.48,
        "height": 16.78,
        "src": "/images/specials/biweekly/12-04-26/page2-item-5.webp"
      },
      {
        "label": "USDA Choice New York Strip Steak or Roast",
        "x": 4.19,
        "y": 31.49,
        "width": 39.05,
        "height": 13.17,
        "src": "/images/specials/biweekly/12-04-26/page2-item-6.webp"
      },
      {
        "label": "Homemade Signature Dips",
        "x": 43.33,
        "y": 37.9,
        "width": 52.48,
        "height": 18.25,
        "src": "/images/specials/biweekly/12-04-26/page2-item-7.webp"
      },
      {
        "label": "Boneless Pork Loin Roast",
        "x": 4.19,
        "y": 45.55,
        "width": 39.05,
        "height": 14.05,
        "src": "/images/specials/biweekly/12-04-26/page2-item-8.webp"
      },
      {
        "label": "Fresh-Baked Julian Pies",
        "x": 43.24,
        "y": 56.36,
        "width": 52.57,
        "height": 17.22,
        "src": "/images/specials/biweekly/12-04-26/page2-item-9.webp"
      },
      {
        "label": "Diestel Turkeys",
        "x": 4.19,
        "y": 60.19,
        "width": 39.05,
        "height": 13.76,
        "src": "/images/specials/biweekly/12-04-26/page2-item-10.webp"
      },
      {
        "label": "Premium American Leg of Lamb",
        "x": 4.19,
        "y": 74.76,
        "width": 39.05,
        "height": 12.8,
        "src": "/images/specials/biweekly/12-04-26/page2-item-11.webp"
      }
    ],
    "textAlternative": {
      "heading": "Butcher Shop Specials & The Freshest Catch",
      "effectiveDates": "Paired with the December 4–31, 2026 holiday ad. This page does not print a separate date range.",
      "offers": [
        {
          "name": "Top Sirloin Roast",
          "price": "$16.99 per lb.",
          "details": "USDA Prime, 100% Midwestern beef."
        },
        {
          "name": "Maine Lobster Tails",
          "price": "$15.99 each",
          "details": "5–6 oz. Frozen and defrosted."
        },
        {
          "name": "Fresh Scottish Salmon",
          "price": "$19.99 per lb.",
          "details": "Rich, buttery flavor and tender, flaky texture."
        },
        {
          "name": "Flat Cut Brisket",
          "price": "$12.99 per lb.",
          "details": "USDA Choice, 100% Midwestern Angus beef."
        },
        {
          "name": "New York Strip Steak or Roast",
          "price": "$23.99 per lb.",
          "details": "USDA Choice, 100% Midwestern Angus beef."
        },
        {
          "name": "Boneless Pork Loin Roast",
          "price": "$7.99 per lb.",
          "details": "Heritage breed pork."
        },
        {
          "name": "Diestel Turkeys",
          "price": "$4.99 per lb.",
          "details": "Frozen and defrosted. Raised on a 100% vegetarian diet with no antibiotics ever."
        },
        {
          "name": "Leg of Lamb",
          "price": "$17.99 per lb.",
          "details": "Premium American lamb."
        }
      ],
      "notices": [
        "Deli party trays are made to order. Choose from Dietz & Watson deli meat and cheese trays, vegetable platters, fruit platters, or mini sandwich trays. Order 48 hours in advance and call the store for details.",
        "Homemade signature dips include French onion, buffalo blue, jalapeño artichoke, and feta cheese.",
        "Fresh-baked Julian Pies are available while supplies last.",
        "BestMeatsSanDiego.com features holiday meat reservations, weekly specials, cooking tips, and upcoming events. Grocery delivery is available through Instacart.",
        "Iowa Meat Farms: 6041 Mission Gorge Road, San Diego, CA 92120. 619-281-5766. Monday–Saturday 9 a.m.–6 p.m. and Sunday 10 a.m.–6 p.m.",
        "Siesel’s Meat & Deli: 4131 Ashton Street, San Diego, CA 92110. 619-275-1234. Monday–Saturday 9 a.m.–7 p.m. and Sunday 9 a.m.–6 p.m."
      ]
    }
  }
];

const weekendAdPath = "/images/specials/weekend/12-12-26";
const weekendEffectiveDates = "Prices effective Saturday, December 12 through Sunday, December 13, 2026 only.";

export const weekendSpecials: SpecialImage[] = [
  {
    id: "weekend-12-12-26-1",
    src: `${weekendAdPath}/page1.webp`,
    detailSrc: `${weekendAdPath}/page1-hd.webp`,
    title: "Marinated Chicken Breast",
    alt: "December 12–13 weekend sale, page 1 of 3. Marinated boneless skinless chicken breast.",
    guidedRegions: [
      { label: "Marinated Chicken Breast", x: 0, y: 39.42, width: 100, height: 60.58, src: `${weekendAdPath}/page1-item-1.webp` },
    ],
    textAlternative: {
      heading: "Savory Goodness",
      effectiveDates: weekendEffectiveDates,
      offers: [
        { name: "Marinated Boneless Skinless Chicken Breast", price: "$4.49 per lb.", details: "Bourbon, rosemary garlic, and assorted flavors." },
      ],
    },
  },
  {
    id: "weekend-12-12-26-2",
    src: `${weekendAdPath}/page2.webp`,
    detailSrc: `${weekendAdPath}/page2-hd.webp`,
    title: "T-Bone & Porterhouse Steaks",
    alt: "December 12–13 weekend sale, page 2 of 3. USDA Choice T-bone and porterhouse steaks.",
    guidedRegions: [
      { label: "T-Bone & Porterhouse Steaks", x: 0, y: 39.42, width: 100, height: 60.58, src: `${weekendAdPath}/page2-item-1.webp` },
    ],
    textAlternative: {
      heading: "Perfect Selection",
      effectiveDates: weekendEffectiveDates,
      offers: [
        { name: "T-Bone Steak", price: "$22.99 per lb.", details: "USDA Choice, 100% Midwestern Angus beef." },
        { name: "Porterhouse Steak", price: "$23.99 per lb.", details: "USDA Choice, 100% Midwestern Angus beef." },
      ],
    },
  },
  {
    id: "weekend-12-12-26-3",
    src: `${weekendAdPath}/page3.webp`,
    detailSrc: `${weekendAdPath}/page3-hd.webp`,
    title: "Bone-In Pork Loin Chop",
    alt: "December 12–13 weekend sale, page 3 of 3. Heritage breed bone-in pork loin chop.",
    guidedRegions: [
      { label: "Bone-In Pork Loin Chop", x: 0, y: 39.42, width: 100, height: 60.58, src: `${weekendAdPath}/page3-item-1.webp` },
    ],
    textAlternative: {
      heading: "Savor the Flavor",
      effectiveDates: weekendEffectiveDates,
      offers: [
        { name: "Bone-In Pork Loin Chop", price: "$6.99 per lb.", details: "Heritage breed pork." },
      ],
    },
  },
];

export const specialsCategories: SpecialsCategory[] = [
  {
    id: "weekly-specials",
    title: "Weekly Specials",
    images: biWeeklySpecials,
  },
  {
    id: "weekend-two-day-only-specials",
    title: "Weekend Two Day Only Specials",
    images: weekendSpecials,
  },
];
