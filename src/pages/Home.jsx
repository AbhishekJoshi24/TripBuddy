import React from "react";
import Hero from "../components/shared/Hero";

const Home = ({ currentUser }) => {
  return (
    <>
      <Hero currentUser={currentUser} />
    </>
  );
};

export default Home;