import { createLazyFileRoute } from "@tanstack/react-router";

export const Route = createLazyFileRoute("/about")({
  component: About,
});

function About() {
  return (
    <div className="card">
      <h1>About</h1>
      <div className="p-2">
        Lorem ipsum dolor sit amet, consectetur adipiscing elit. Pellentesque
        purus mi, pretium a ligula a, commodo blandit orci. Suspendisse vitae
        feugiat sem. In tristique lectus quis augue aliquam, vel tempor urna
        viverra. Vivamus dolor sapien, ultricies non sagittis vel, bibendum et
        nisl. Fusce mollis pharetra est eu efficitur. Lorem ipsum dolor sit
        amet, consectetur adipiscing elit. Donec sodales varius elit, vitae
        molestie magna porttitor sit amet. Fusce id diam a turpis ornare maximus
        id eu elit. Class aptent taciti sociosqu ad litora torquent per conubia
        nostra, per inceptos himenaeos. Etiam non augue in metus iaculis
        eleifend.
      </div>
    </div>
  );
}
