const FloorMarker = ({ marker, onSelect, isHovered, onHoverChange }) => (
  <group position={[marker[0], 0.012, marker[1]]} rotation-x={-Math.PI / 2}>
    <mesh
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta < 6) onSelect();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        onHoverChange(true);
      }}
      onPointerOut={() => onHoverChange(false)}
    >
      <circleGeometry args={[0.27, 40]} />
      <meshBasicMaterial color="#F59E0B" transparent opacity={isHovered ? 0.35 : 0.08} depthWrite={false} />
    </mesh>
    <mesh position-z={0.002}>
      <ringGeometry args={[0.2, 0.225, 48]} />
      <meshBasicMaterial color={isHovered ? "#F59E0B" : "#FAFAF9"} transparent opacity={0.9} depthWrite={false} />
    </mesh>
  </group>
);

export default FloorMarker;
