export default function Estado({ image, width, height, title, titleRef, nota, children, actions }) {
  return (
    <section className="estado">
      <img className="estado__imagen" src={image} alt="" width={width} height={height} />
      <h1 className="estado__titulo" ref={titleRef} tabIndex={-1}>
        {title}
      </h1>
      <p className="estado__texto">{children}</p>
      {nota && <p className="estado__nota">{nota}</p>}
      {actions && <div className="estado__acciones">{actions}</div>}
    </section>
  );
}
