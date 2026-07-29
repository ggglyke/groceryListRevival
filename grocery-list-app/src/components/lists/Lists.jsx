import React from "react";
import Dropdown from "react-bootstrap/Dropdown";
import { FaPlus } from "react-icons/fa";

import useLists from "./useLists";
import ListItem from "./ListItem";
import EmptyLists from "./EmptyLists";
import Skeleton from "../ui/Skeleton";
import PageLayout from "../layout/PageLayout";
import TooltipComponent from "../reusable/tooltip.component";

export default function Lists({ userId }) {
  const { lists, isLoading, error, createList } = useLists({ userId });

  if (!userId) return <Skeleton variant="lists" />;
  if (isLoading) return <Skeleton variant="lists" />;

  const createDropdown = (
    <Dropdown>
      <Dropdown.Toggle variant="primary" id="dropdown-basic">
        <FaPlus /> Créer une liste
      </Dropdown.Toggle>

      <Dropdown.Menu>
        <Dropdown.Item onClick={() => createList(false)}>
          Liste simple
          <TooltipComponent
            config={{ size: ".75em" }}
            text={[
              "Des éléments à cocher, c'est tout.",
              <br />,
              " Idéal pour une TODO list.",
            ]}
          />
        </Dropdown.Item>
        <Dropdown.Item onClick={() => createList(true)}>
          Liste de courses (rayonnage, magasin)
          <TooltipComponent
            config={{ size: ".75em" }}
            text={[
              "Une liste que vous attribuez à un magasin, avec des rayons dans un ordre que vous définissez. ",
              <br />,
              " Idéal pour une liste de courses.",
            ]}
          />
        </Dropdown.Item>
      </Dropdown.Menu>
    </Dropdown>
  );

  return (
    <>
      {lists.length > 0 ? (
        <PageLayout
          breadcrumbs={[{ label: "Listes", path: "/lists" }]}
          title="Mes listes"
          headerActions={createDropdown}
          error={error}
          bare
        >
          <div className="lists-cards">
            {lists.map((list) => (
              <ListItem key={list._id} list={list} />
            ))}
          </div>
        </PageLayout>
      ) : (
        <EmptyLists createList={createList} />
      )}
    </>
  );
}
