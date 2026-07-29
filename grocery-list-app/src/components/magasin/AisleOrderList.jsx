import React from "react";
import { Link } from "react-router-dom";
import { DragDropContext, Droppable, Draggable } from "react-beautiful-dnd";
import { FaChevronUp, FaChevronDown } from "react-icons/fa";
import { RxDragHandleDots2 } from "react-icons/rx";

export default function AisleOrderList({ aisles, onDragEnd, onMove }) {
  const lastIndex = (aisles?.length || 0) - 1;

  return (
    <div className="aisle-order">
      <div className="aisle-order__help">
        Changez l'ordre des rayons par glisser-déposer, ou avec les flèches
        monter / descendre. L'ordre des rayons détermine l'ordre d'affichage des
        produits dans vos listes.
        <Link to="/aisles" className="aisle-order__help-link">
          Gérer les rayons
        </Link>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="droppable-1">
          {(provided) => (
            <ul
              className="list-group"
              ref={provided.innerRef}
              {...provided.droppableProps}
            >
              {aisles && aisles.length > 0 ? (
                aisles.map((aisle, index) => (
                  <Draggable
                    key={aisle._id}
                    draggableId={"draggable-" + aisle._id}
                    index={index}
                  >
                    {(provided) => (
                      <li
                        className="list-group-item aisle-order__row"
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                      >
                        <span
                          className="drag-handle"
                          aria-label="Déplacer par glisser-déposer"
                          {...provided.dragHandleProps}
                        >
                          <RxDragHandleDots2 />
                        </span>
                        <span className="aisle-order__num">{index + 1}</span>
                        <span className="aisle-order__name">{aisle.title}</span>

                        {onMove && (
                          <span className="aisle-order__arrows">
                            <button
                              type="button"
                              className="aisle-order__arrow"
                              onClick={() => onMove(index, -1)}
                              disabled={index === 0}
                              aria-label={`Monter ${aisle.title}`}
                            >
                              <FaChevronUp />
                            </button>
                            <button
                              type="button"
                              className="aisle-order__arrow"
                              onClick={() => onMove(index, 1)}
                              disabled={index === lastIndex}
                              aria-label={`Descendre ${aisle.title}`}
                            >
                              <FaChevronDown />
                            </button>
                          </span>
                        )}
                      </li>
                    )}
                  </Draggable>
                ))
              ) : (
                <li className="list-group-item text-muted">
                  Aucun rayon trouvé
                </li>
              )}
              {provided.placeholder}
            </ul>
          )}
        </Droppable>
      </DragDropContext>
    </div>
  );
}
