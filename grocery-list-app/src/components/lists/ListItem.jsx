import React from "react";

import { Link } from "react-router-dom";

import Moment from "react-moment";
import moment from "moment";
import "moment/locale/fr";
import { FaChevronRight } from "react-icons/fa";

moment.locale("fr");

export default function ListItem({ list }) {
  const count = (list.products.length || 0) + (list.customProducts.length || 0);
  const isCourses = list.hasAisles !== false;
  const itemWord = isCourses
    ? count > 1
      ? "produits"
      : "produit"
    : count > 1
    ? "éléments"
    : "élément";

  return (
    <Link
      to={"/lists/" + list._id}
      className={`list-card ${isCourses ? "list-card--groc" : "list-card--simple"}`}
    >
      <div className="list-card__main">
        <h3 className="list-card__name">{list.title}</h3>
        <div className="list-card__sub">
          <span>
            Modifiée <Moment fromNow>{list.updatedAt}</Moment>
          </span>
        </div>
      </div>
      <span className="list-card__count">
        {count} {itemWord}
      </span>
      <FaChevronRight className="list-card__chev" />
    </Link>
  );
}
